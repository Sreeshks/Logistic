"""
Keep only the `public` schema from a Supabase cluster dump (plain SQL).

Usage:
    python scripts/filter_supabase_dump.py <dump.sql> <public_only.sql>

Drops Supabase-only schemas (auth, storage, realtime, extensions, vault, ...),
role grants (anon/authenticated/service_role), ACLs and OWNER TO statements,
so the result loads into a plain PostgreSQL server.
"""
import re
import sys

HEADER = re.compile(r"^-- Name: .*?; Type: .*?; Schema: (?P<schema>[^;]*);")
DATA_HEADER = re.compile(r"^-- Data for Name: .*?; Type: .*?; Schema: (?P<schema>[^;]*);")
SKIP_LINE = re.compile(
    r"^(\\restrict|\\unrestrict|ALTER .* OWNER TO|GRANT |REVOKE |ALTER DEFAULT PRIVILEGES)"
)


def filter_dump(src_path: str, dst_path: str) -> None:
    with open(src_path, encoding="utf-8", errors="replace") as src:
        lines = src.readlines()

    out = []
    keep = True  # preamble (SET statements, etc.) is kept
    in_preamble = True

    for line in lines:
        m = HEADER.match(line) or DATA_HEADER.match(line)
        if m:
            in_preamble = False
            keep = m.group("schema") == "public"
        elif in_preamble:
            keep = True
        if keep and not SKIP_LINE.match(line):
            out.append(line)

    with open(dst_path, "w", encoding="utf-8") as dst:
        dst.writelines(out)
    print(f"Wrote {len(out)} lines to {dst_path}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    filter_dump(sys.argv[1], sys.argv[2])
