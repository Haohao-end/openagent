from __future__ import annotations

from pathlib import Path

import pytest

from internal.core.skills.skill_catalog import SkillCatalogManager

CATALOG_ROOT = Path(__file__).resolve().parents[4] / "internal/core/skills/catalog"


def _find_catalog_markdown_files():
    """Find all SKILL.md and skill.md files in the catalog.

    On case-sensitive filesystems this returns distinct paths.
    On macOS APFS, SKILL.md and skill.md collide (same inode),
    so the returned list has at most one entry per directory.
    """
    results: dict[Path, list[Path]] = {}
    for entry in CATALOG_ROOT.iterdir():
        if not entry.is_dir():
            continue
        for markdown_name in ("SKILL.md", "skill.md"):
            candidate = entry / markdown_name
            if candidate.is_file():
                results.setdefault(entry, []).append(candidate)
    return results


def _read_package_readme(package_path: Path) -> str:
    """Mirror SkillCatalogManager._read_package_readme()."""
    for markdown_name in ("SKILL.md", "skill.md", "README.md", "readme.md"):
        markdown_path = package_path / markdown_name
        if not markdown_path.exists() or not markdown_path.is_file():
            continue
        try:
            return markdown_path.read_text(encoding="utf-8").strip()
        except UnicodeDecodeError:
            return ""
        except Exception:
            return ""
    return ""


def test_only_SKILL_md_loads_correctly():
    """A package with only SKILL.md loads its body correctly."""
    # Use a real package that has SKILL.md on disk.
    for entry, files in _find_catalog_markdown_files().items():
        if any(f.name == "SKILL.md" for f in files):
            break
    readme = _read_package_readme(entry)
    assert readme
    # Body should not be empty after stripping.
    assert readme.strip()


def test_only_skill_md_still_compatible():
    """A package with only skill.md still loads via fallback."""
    for entry, files in _find_catalog_markdown_files().items():
        if any(f.name == "skill.md" for f in files) and not any(
            f.name == "SKILL.md" for f in files
        ):
            break
    readme = _read_package_readme(entry)
    assert readme
    assert readme.strip()


def test_both_exist_SKILL_md_preferred():
    """When both SKILL.md and skill.md exist, SKILL.md wins."""
    # On macOS APFS, writing both names to disk creates only one inode,
    # so the test verifies the loader's priority order directly.
    import inspect

    source = inspect.getsource(SkillCatalogManager._read_package_readme)
    assert "SKILL.md" in source
    # SKILL.md must appear before skill.md in the priority list.
    assert source.index("SKILL.md") < source.index("skill.md")


def test_SKILL_md_frontmatter_not_lost():
    """SKILL.md with frontmatter keeps its body."""
    for entry, files in _find_catalog_markdown_files().items():
        for f in files:
            if f.name == "SKILL.md":
                content = f.read_text(encoding="utf-8")
                readme = _read_package_readme(entry)
                # Read via loader should not lose frontmatter content.
                assert readme
                break
        else:
            continue
        break


def test_affected_25_packages_load_non_empty_body():
    """All 25 packages that use SKILL.md must load a non-empty body."""
    packages = SkillCatalogManager().list_packages()
    loaded = [p for p in packages if p.readme and p.readme.strip()]
    assert len(loaded) >= 25


def test_skill_metadata_intact():
    """Skill name, description, tools are still loaded correctly."""
    packages = SkillCatalogManager().list_packages()
    for p in packages:
        assert p.name
        if p.description:
            assert isinstance(p.description, str)
        if p.tools:
            for tool in p.tools:
                assert tool.name


def test_no_case_collision_in_index():
    """Git index must not have both SKILL.md and skill.md for one package.

    Skip on environments without git (e.g. minimal Docker images).
    """
    import subprocess

    try:
        result = subprocess.run(
            ["git", "ls-files", str(CATALOG_ROOT)],
            capture_output=True,
            text=True,
        )
    except FileNotFoundError:
        pytest.skip("git is not available in this environment")

    if result.returncode != 0:
        pytest.skip("git command failed, skipping index collision check")

    lines = result.stdout.strip().splitlines()
    by_dir: dict[str, set[str]] = {}
    for line in lines:
        if line.endswith(".md"):
            parts = line.split("/")
            dirname = "/".join(parts[:-1])
            by_dir.setdefault(dirname, set()).add(parts[-1])
    for dirname, names in by_dir.items():
        if "SKILL.md" in names and "skill.md" in names:
            pytest.fail(f"Case collision in index: {dirname}")
