import { describe, it, expect } from 'vitest'
import { validatePythonSyntax, checkCodeQuality } from '@/utils/python-validator'
import { i18n } from '@/i18n'

describe('Python Validator', () => {
  describe('validatePythonSyntax', () => {
    it('should validate correct Python code', () => {
      const code = `def main(params):
    x = int(params.get('x', 0))
    y = int(params.get('y', 0))
    return {'result': x + y}`

      const result = validatePythonSyntax(code)
      expect(result.isValid).toBe(true)
      expect(result.errors.length).toBe(0)
    })

    it('should detect missing main function', () => {
      const code = `def test():
    pass`

      const result = validatePythonSyntax(code)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.message.includes('main(params) 函数定义'))).toBe(true)
    })

    it('should detect incorrect main function signature', () => {
      const code = `def main():
    return {}`

      const result = validatePythonSyntax(code)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.message.includes('main 函数必须接受 params 参数: def main(params):'))).toBe(true)
    })

    it('should detect indentation errors', () => {
      const code = `def main(params):
return {}`

      const result = validatePythonSyntax(code)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.message.includes('IndentationError: 预期缩进块'))).toBe(true)
    })

    it('should detect unmatched brackets', () => {
      const code = `def main(params):
    result = (x + y
    return {'result': result}`

      const result = validatePythonSyntax(code)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.message.includes('SyntaxError: 未闭合的'))).toBe(true)
    })

    it('should warn about missing return statement', () => {
      const code = `def main(params):
    x = 1
    y = 2`

      const result = validatePythonSyntax(code)
      expect(result.warnings.some(w => w.message.includes('main 函数应该返回一个字典对象'))).toBe(true)
    })

    it('should warn about incorrect indentation spacing', () => {
      const code = `def main(params):
  return {}`

      const result = validatePythonSyntax(code)
      expect(result.warnings.some(w => w.message.includes('PEP 8: 缩进应该是 4 个空格'))).toBe(true)
    })
  })

  describe('checkCodeQuality', () => {
    it('should suggest using params.get()', () => {
      const code = `def main(params):
    x = params['x']
    return {'result': x}`

      const suggestions = checkCodeQuality(code)
      expect(suggestions.some(s => s.message.includes("params.get('key', default)"))).toBe(true)
    })

    it('should suggest type conversion', () => {
      const code = `def main(params):
    x = params.get('x')
    return {'result': x}`

      const suggestions = checkCodeQuality(code)
      expect(suggestions.some(s => s.message.includes('建议对输入参数进行类型转换（如 int(), float() 等）'))).toBe(true)
    })

    it('should suggest exception handling', () => {
      const code = `def main(params):
    x = int(params.get('x', 0))
    return {'result': x}`

      const suggestions = checkCodeQuality(code)
      expect(suggestions.some(s => s.message.includes('建议添加异常处理（try-except）以处理类型转换错误'))).toBe(true)
    })
  })

  describe('localization', () => {
    it('localizes validation messages for en-US', () => {
      const previousLocale = i18n.global.locale.value
      i18n.global.locale.value = 'en-US'
      try {
        const result = validatePythonSyntax('def main():\nreturn {}')
        expect(result.errors.some(e => e.message.includes('main(params)'))).toBe(true)
        expect(result.errors.some(e => e.message.includes('IndentationError: Expected an indented block'))).toBe(true)
        expect(result.warnings.some(w => w.message.includes('PEP 8: Indentation should be 4 spaces'))).toBe(false)

        const spaced = validatePythonSyntax('def main(params):\n  return {}')
        expect(spaced.warnings.some(w => w.message.includes('PEP 8: Indentation should be 4 spaces'))).toBe(true)

        const suggestions = checkCodeQuality("def main(params):\n    x = params['x']\n    return {'result': x}")
        expect(suggestions.some(s => s.message.includes("params.get('key', default)"))).toBe(true)
      } finally {
        i18n.global.locale.value = previousLocale
      }
    })
  })
})
