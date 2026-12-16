from dataclasses import dataclass
from types import SimpleNamespace
from threading import Thread
from typing import Any
from uuid import UUID

from flask import request, current_app, Flask
from injector import inject
from sqlalchemy import desc
from wechatpy import parse_message
from wechatpy.exceptions import InvalidSignatureException
from wechatpy.replies import TextReply
from wechatpy.utils import check_signature

from internal.core.agent.agents import FunctionCallAgent, ReACTAgent
from internal.core.agent.entities.agent_entity import AgentConfig
from internal.core.language_model.entities.model_entity import ModelFeature
from internal.core.memory import TokenBufferMemory
from internal.entity.app_entity import AppStatus
from internal.entity.conversation_entity import MessageStatus, InvokeFrom
from internal.entity.dataset_entity import RetrievalSource
from internal.entity.platform_entity import WechatConfigStatus
from internal.exception import FailException
from internal.model import App, WechatEndUser, EndUser, Message, WechatMessage, Conversation
from pkg.sqlalchemy import SQLAlchemy
from .app_config_service import AppConfigService, call_config_loader
from .app_service import AppService
from .base_service import BaseService
from .conversation_service import ConversationService
from .language_model_service import LanguageModelService
from .retrieval_service import RetrievalService


@inject
@dataclass
class WechatService(BaseService):
    """微信公众号服务"""
    db: SQLAlchemy
    retrieval_service: RetrievalService
    app_config_service: AppConfigService
    conversation_service: ConversationService
    language_model_service: LanguageModelService
    app_service: AppService | None = None

    def wechat(self, app_id: UUID):
        """微信公众号(订阅号/服务号)校验与消息推送, 运行逻辑参考`Agent对接微信公众号思路.drawio`"""
        # 1.根据传递的app_id获取应用信息，并校验应用是否已发布
        app = self.get(App, app_id)
        if not app or app.status != AppStatus.PUBLISHED:
            # 2.根据不同的请求方法返回不同的数据，GET请求抛出错误、POST请求返回提示信息
            if request.method == "GET":
                raise FailException("该应用未发布或不存在，无法使用，请核实后重试")
            else:
                msg = parse_message(request.data) if request.data else None
                reply = TextReply(content="该应用未发布或不存在，无法使用，请核实后重试", message=msg)
                return reply.render()

        # 3.获取应用的Wechat发布配置信息，并根据GET/POST返回不同的数据
        wechat_config = app.wechat_config
        if wechat_config.status != WechatConfigStatus.CONFIGURED:
            if request.method == "GET":
                raise FailException("该应用未发布到微信公众号，无法使用，请核实后重试")
            else:
                msg = parse_message(request.data) if request.data else None
                reply = TextReply(content="该应用未发布到微信公众号，无法使用，请核实后重试", message=msg)
                return reply.render()

        # 4.校验通过，根据不同的方法执行不同的操作，GET方法校验权限，POST方法推送数据
        if request.method == "GET":
            # 5.从query中提取推送的签名、时间戳、nonce、echostr等数据
            signature = request.args.get("signature")
            timestamp = request.args.get("timestamp")
            nonce = request.args.get("nonce")
            echostr = request.args.get("echostr")

            # 6.校验签名信息，如果成功则原样返回echostr，否则抛出异常
            try:
                check_signature(wechat_config.wechat_token, signature, timestamp, nonce)
                return echostr
            except InvalidSignatureException:
                raise FailException("微信公众号服务器配置接入失败")
        else:
            # 7.校验POST消息推送的签名信息，防止伪造请求消耗资源
            signature = request.args.get("signature")
            timestamp = request.args.get("timestamp")
            nonce = request.args.get("nonce")
            try:
                check_signature(wechat_config.wechat_token, signature, timestamp, nonce)
            except InvalidSignatureException:
                raise FailException("微信公众号服务器配置接入失败")

            # 8.签名校验通过后再解析消息体并校验消息类型，仅支持传递文本消息
            try:
                msg = parse_message(request.data)
            except Exception:
                raise FailException("微信消息格式解析失败")
            if not msg or msg.type != "text":
                reply = TextReply(content="抱歉，该Agent目前暂时只支持文本消息。", message=msg)
                return reply.render()

            # 8.获取消息内容与发送方账号(FromUserName/openid)，并查询wechat_end_user
            # wechatpy 中 source 对应 FromUserName（用户 openid），target 对应 ToUserName（公众号）
            content = msg.content
            openid = msg.source
            wechat_end_user = self.db.session.query(WechatEndUser).filter(
                WechatEndUser.openid == openid,
                WechatEndUser.app_id == app.id,
            ).one_or_none()

            # 9.如果wechat_end_user不存在则创建终端用户并关联记录
            if not wechat_end_user:
                with self.db.auto_commit():
                    # 10.新增终端用户并刷新获取id
                    end_user = EndUser(tenant_id=app.account_id, app_id=app.id)
                    self.db.session.add(end_user)
                    self.db.session.flush()

                    # 11.新增微信终端用户
                    wechat_end_user = WechatEndUser(
                        openid=openid,
                        app_id=app.id,
                        end_user_id=end_user.id,
                    )
                    self.db.session.add(wechat_end_user)

            # 12.判断消息的内容是否为1，并查询未推送的消息内容
            if content.strip() == "1":
                # 13.查询微信消息记录
                wechat_message = self.db.session.query(WechatMessage).filter(
                    WechatMessage.wechat_end_user_id == wechat_end_user.id,
                ).order_by(desc("created_at")).first()

                # 14.检测微信消息是否存在并且未推送消息
                if wechat_message and wechat_message.is_pushed is False:
                    # 15.查询微信消息关联的Agent消息
                    message = self.get(Message, wechat_message.message_id)

                    # 16.当消息记录存在时才执行推送操作
                    if message:
                        push_content = ""
                        # 17.根据不同的消息状态执行不同的操作
                        if message.status in [MessageStatus.NORMAL, MessageStatus.STOP]:
                            # 18.单独处理答案已生成或未生成的场景
                            if message.answer.strip() != "":
                                push_content = message.answer.strip()
                                self.update(wechat_message, is_pushed=True)
                            else:
                                push_content = "该Agent智能体任务正在处理中，请稍后重新回复`1`获取结果。"
                        elif message.status == MessageStatus.TIMEOUT:
                            push_content = "该Agent智能体处理任务超时，请重新发起提问。"
                        elif message.status == MessageStatus.ERROR:
                            push_content = f"该Agent智能体处理任务出错，请重新发起提问，错误信息: {message.error}。"
                        reply = TextReply(content=push_content, message=msg)
                        return reply.render()

            # 19.消息不存在或者已推送，则将`1`作为普通输入，获取校验后的Agent运行时配置
            app_config = call_config_loader(
                self.app_config_service.get_app_config,
                app,
                persist_changes=False,
            )

            # 20.创建一条消息记录与微信消息推送记录
            conversation = wechat_end_user.conversation
            message = self.create(Message, **{
                "app_id": app.id,
                "conversation_id": conversation.id,
                "invoke_from": InvokeFrom.SERVICE_API,
                "created_by": wechat_end_user.end_user_id,
                "query": content,
                "image_urls": [],
                "status": MessageStatus.NORMAL,
            })
            self.create(WechatMessage, **{
                "wechat_end_user_id": wechat_end_user.id,
                "message_id": message.id,
                "is_pushed": False,
            })

            # 21.创建子线程，在子线程中运行Agent并对话
            thread = Thread(
                target=self._thread_chat,
                kwargs={
                    "flask_app": current_app._get_current_object(),
                    "app_id": app.id,
                    "app_config": app_config,
                    "conversation_id": conversation.id,
                    "message_id": message.id,
                    "query": content,
                }
            )
            thread.start()

            # 22.响应提示信息
            reply = TextReply(content="思考中，请回复“1”获取结果。", message=msg)
            return reply.render()

    def _thread_chat(
            self,
            flask_app: Flask,
            app_id: UUID,
            app_config: dict[str, Any],
            message_id: UUID,
            conversation_id: UUID,
            query: str,
    ):
        """使用子线程创建会话信息，避免数据处理超过5s"""
        with flask_app.app_context():
            # 1.从语言模型中根据模型配置获取模型实例
            app = self.get(App, app_id)
            llm = self.language_model_service.load_language_model(app_config.get("model_config", {}))

            # 2.实例化TokenBufferMemory用于提取短期记忆
            conversation = self.get(Conversation, conversation_id)
            token_buffer_memory = TokenBufferMemory(
                db=self.db,
                conversation=conversation,
                model_instance=llm,
            )
            history = token_buffer_memory.get_history_prompt_messages(
                message_limit=app_config["dialog_round"],
            )

            # 3.根据应用配置构建运行时工具
            tools = AppService._build_runtime_tools_for_config(
                app_config_service=self.app_config_service,
                retrieval_service=self.retrieval_service,
                app_service=self.app_service,
                account=SimpleNamespace(id=app.account_id),
                draft_app_config=app_config,
                flask_app=flask_app._get_current_object(),
            )

            # 4.根据LLM是否支持tool_call决定使用不同的Agent
            agent_class = FunctionCallAgent if ModelFeature.TOOL_CALL in llm.features else ReACTAgent
            agent_binding_prompt_appendix = AppService._build_agent_binding_prompt_appendix(
                app_config.get("agent_bindings", [])
            )
            preset_prompt = app_config["preset_prompt"]
            prompt_parts = [preset_prompt.strip()]
            if agent_binding_prompt_appendix:
                prompt_parts.append(agent_binding_prompt_appendix.strip())
            preset_prompt = "\n\n".join(part for part in prompt_parts if part)
            agent = agent_class(
                llm=llm,
                agent_config=AgentConfig(
                    user_id=app.account_id,
                    invoke_from=InvokeFrom.SERVICE_API,
                    preset_prompt=preset_prompt,
                    enable_long_term_memory=app_config["long_term_memory"]["enable"],
                    language_model_service=self.language_model_service,
                    tools=tools,
                    review_config=app_config["review_config"],
                ),
            )

            # 5.定义智能体状态基础数据
            agent_state = {
                "messages": [llm.convert_to_human_message(query, [])],
                "history": history,
                "long_term_memory": conversation.summary,
            }

            # 6.调用智能体获取执行结果
            agent_result = agent.invoke(agent_state)

            # 7.将数据存储到数据库中，包含会话、消息、推理过程
            self.conversation_service.save_agent_thoughts(
                account_id=app.account_id,
                app_id=app.id,
                app_config=app_config,
                conversation_id=conversation.id,
                message_id=message_id,
                agent_thoughts=agent_result.agent_thoughts,
            )
