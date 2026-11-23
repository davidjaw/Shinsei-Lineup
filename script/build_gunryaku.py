"""PK3 時勢武英 table for the 配將 front end: data/gunryaku.yaml (vendored from the engine) -> .build/gunryaku.json.

Keyed the way saves are: heroes and skills by their JP catalog key (.build/heroes.json, .build/skills.json), options by
cfg id. Only the options some hero lists are kept, with the text the picker shows.

The 拓印 skills are not catalog rows (engine supervisor, 2026-11-23: every name in skills.json is an engine skill, so they
stay out of it). Each one's row is derived here from its base's row (and the base's Japanese from .build/ja.json, so this
runs after build_ja_overlay.py) under its own name, cfg id and learner; the front ends add these rows to their catalog.
An option that changes a skill of its hero carries `skill` (data/gunryaku_skill.yaml, site-owned).
Fails when a name does not resolve, so a table change the catalog has not caught up with stops the build.
"""

import copy
import json
import sys

import yaml

from paths import BUILD_DIR, DATA_DIR, HEROES_JSON, SKILLS_JSON

SOURCE = DATA_DIR / "gunryaku.yaml"
SKILL_MODS = DATA_DIR / "gunryaku_skill.yaml"
MOD_KEYS = {"of", "type", "part", "rate"}
JA_JSON = BUILD_DIR / "ja.json"
OUT = BUILD_DIR / "gunryaku.json"


def by_name(path):
    return {row["name"]: row for row in json.loads(path.read_text("utf-8"))}


def resolve(table, name, kind):
    if name not in table:
        sys.exit(f"[gunryaku] {kind} {name} is not in the catalog")
    return table[name]


def tuo_row(base, cfg_id, row, learner_key):
    out = copy.deepcopy(base)
    out.update(name=row["name"], name_jp=row["ja"], cfg_id=cfg_id, learner=learner_key, source_hero="", unique_hero="",
               is_unique=False, is_teachable=False, is_fixed=False, is_event_skill=False)
    return out


def main():
    src = yaml.safe_load(SOURCE.read_text("utf-8"))
    heroes, skills = by_name(HEROES_JSON), by_name(SKILLS_JSON)
    ja_skills = json.loads(JA_JSON.read_text("utf-8")).get("skills", {}) if JA_JSON.exists() else {}
    key = lambda row: row.get("name_jp") or row["name"]
    picked = {i for h in src["heroes"].values() for i in h["special"] + h["normal"]}
    mods = yaml.safe_load(SKILL_MODS.read_text("utf-8")) or {}
    for cfg_id, mod in mods.items():
        if cfg_id not in picked or cfg_id in src["skills"]:
            sys.exit(f"[gunryaku] skill change {cfg_id} is not a picked option")
        if mod.get("of") not in ("own", "taught") or set(mod) - MOD_KEYS:
            sys.exit(f"[gunryaku] skill change {cfg_id} has a bad shape: {mod}")
        # The rate is the site's reading of the engine's text: a text that no longer says it stops the build.
        if mod.get("rate") and f"+{mod['rate']} %" not in (src["rows"][cfg_id].get("text") or ""):
            sys.exit(f"[gunryaku] skill change {cfg_id}: rate {mod['rate']} is not in the engine's text {src['rows'][cfg_id].get('text')!r}")
    rows = {}
    for cfg_id, row in src["rows"].items():
        if cfg_id not in picked:
            continue
        if not row.get("text"):
            sys.exit(f"[gunryaku] option {cfg_id} {row['name']} is picked but has no text")
        troop = (row.get("fold") or {}).get("troop_level")
        rows[str(cfg_id)] = {"name": row["name"], "name_jp": row.get("ja") or row["name"], "text": row["text"], **({"cost": row["cost"]} if row.get("cost") else {}), **({"troop_level": troop} if troop else {}), **({"skill": mods[cfg_id]} if cfg_id in mods else {})}
    tuo = {}
    for cfg_id, row in src["skills"].items():
        base = resolve(skills, row["base"], "skill")
        learner = key(resolve(heroes, row["learner"], "hero"))
        ja = ja_skills.get(row["base"])
        tuo[str(cfg_id)] = {
            "name": row["name"],
            "name_jp": row["ja"],
            "base": key(base),
            "learner": learner,
            "row": tuo_row(base, cfg_id, row, learner),
            **({"ja": {**ja, "name": row["ja"]}} if ja else {}),
        }
    out = {
        "season": {k: src["season"][k] for k in ("id", "starts", "ends")},
        "pick": src["pick"],
        "values_source": src["values_source"],
        "heroes": {key(resolve(heroes, name, "hero")): {"special": h["special"], "normal": h["normal"]} for name, h in src["heroes"].items()},
        "options": rows,
        "skills": tuo,
    }
    missing = picked - {int(k) for k in rows} - {int(k) for k in tuo}
    if missing:
        sys.exit(f"[gunryaku] picked ids with no row: {sorted(missing)}")
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=2), "utf-8")
    print(f"[gunryaku] {len(out['heroes'])} heroes, {len(rows)} options, {len(tuo)} 拓印 skills -> {OUT}")


if __name__ == "__main__":
    main()
