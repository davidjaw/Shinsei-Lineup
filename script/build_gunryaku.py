"""PK3 時勢武英 table for the 配將 front end: data/gunryaku.yaml (vendored from the engine) -> .build/gunryaku.json.

Keyed the way saves are: heroes and skills by their JP catalog key (.build/heroes.json, .build/skills.json), options by
cfg id. Only the options some hero lists are kept, with the text the picker shows. Fails when a name does not resolve,
so a table change that the catalog has not caught up with stops the build.
"""

import json
import sys

import yaml

from paths import BUILD_DIR, DATA_DIR, HEROES_JSON, SKILLS_JSON

SOURCE = DATA_DIR / "gunryaku.yaml"
OUT = BUILD_DIR / "gunryaku.json"


def jp_keys(path):
    return {row["name"]: row.get("name_jp") or row["name"] for row in json.loads(path.read_text("utf-8"))}


def resolve(table, name, kind):
    if name not in table:
        sys.exit(f"[gunryaku] {kind} {name} is not in the catalog")
    return table[name]


def main():
    src = yaml.safe_load(SOURCE.read_text("utf-8"))
    heroes, skills = jp_keys(HEROES_JSON), jp_keys(SKILLS_JSON)
    picked = {i for h in src["heroes"].values() for i in h["special"] + h["normal"]}
    rows = {}
    for cfg_id, row in src["rows"].items():
        if cfg_id not in picked:
            continue
        if not row.get("text"):
            sys.exit(f"[gunryaku] option {cfg_id} {row['name']} is picked but has no text")
        rows[str(cfg_id)] = {"name": row["name"], "name_jp": row.get("ja") or row["name"], "text": row["text"], **({"cost": row["cost"]} if row.get("cost") else {})}
    tuo = {
        str(cfg_id): {
            "name": row["name"],
            "name_jp": resolve(skills, row["name"], "skill"),
            "base": resolve(skills, row["base"], "skill"),
            "learner": resolve(heroes, row["learner"], "hero"),
        }
        for cfg_id, row in src["skills"].items()
    }
    out = {
        "season": {k: src["season"][k] for k in ("id", "starts", "ends")},
        "pick": src["pick"],
        "values_source": src["values_source"],
        "heroes": {resolve(heroes, name, "hero"): {"special": h["special"], "normal": h["normal"]} for name, h in src["heroes"].items()},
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
