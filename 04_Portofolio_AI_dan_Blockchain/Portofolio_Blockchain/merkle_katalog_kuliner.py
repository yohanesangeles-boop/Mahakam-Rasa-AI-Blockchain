"""
Portofolio Blockchain (M2): Hashing SHA-256 & Merkle Tree Katalog Fakta Kuliner Kaltim
Menghasilkan 04_Portofolio_AI_dan_Blockchain/Portofolio_Blockchain/merkle_proof_output.json
"""

import json
import hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
CATALOG_PATH = ROOT / "02_Data_dan_Aset" / "katalog_fakta_kuliner.json"
OUT_JSON = Path(__file__).resolve().parent / "merkle_proof_output.json"


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def build_merkle_tree(leaves_hex):
    level = list(leaves_hex)
    tree = [level]
    while len(level) > 1:
        nxt = []
        for i in range(0, len(level), 2):
            left = level[i]
            right = level[i + 1] if i + 1 < len(level) else left
            nxt.append(sha256_hex((left + right).encode("utf-8")))
        level = nxt
        tree.append(level)
    return tree


def get_merkle_proof(tree, index: int):
    proof = []
    idx = index
    for level in tree[:-1]:
        sibling_idx = idx ^ 1
        sibling = level[sibling_idx] if sibling_idx < len(level) else level[idx]
        position = "right" if idx % 2 == 0 else "left"
        proof.append({"position": position, "hash": sibling})
        idx //= 2
    return proof


def verify_proof(leaf_hash: str, proof: list, root_hash: str) -> bool:
    cur = leaf_hash
    for step in proof:
        if step["position"] == "right":
            cur = sha256_hex((cur + step["hash"]).encode("utf-8"))
        else:
            cur = sha256_hex((step["hash"] + cur).encode("utf-8"))
    return cur == root_hash


def main():
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    dishes = list(catalog["dishes"].items())
    leaves = []
    for dish_id, dish_obj in dishes:
        canonical = json.dumps(dish_obj, sort_keys=True, ensure_ascii=False).encode("utf-8")
        leaves.append({"dish_id": dish_id, "leaf_sha256": sha256_hex(canonical)})

    tree = build_merkle_tree([x["leaf_sha256"] for x in leaves])
    root_hash = tree[-1][0]

    proof_0 = get_merkle_proof(tree, 0)
    verified_0 = verify_proof(leaves[0]["leaf_sha256"], proof_0, root_hash)
    assert verified_0 is True

    output = {
        "catalog_version": catalog["catalog_version"],
        "merkle_root": root_hash,
        "leaves": leaves,
        "sample_proof_for_dish_0": {
            "dish_id": leaves[0]["dish_id"],
            "proof": proof_0,
            "verified": verified_0,
        },
    }
    OUT_JSON.write_text(json.dumps(output, indent=2, ensure_ascii=False), encoding="utf-8")
    print("MERKLE_TREE_OK:", root_hash)


if __name__ == "__main__":
    main()
