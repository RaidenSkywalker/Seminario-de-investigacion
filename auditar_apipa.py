import glob, json, os

base = os.path.expanduser("~/Escritorio/Tesis_VLAN_ACL_Educativa")
jsons = sorted(glob.glob(os.path.join(base, "*.json")), key=os.path.getmtime)
target = [f for f in jsons if "despues" in os.path.basename(f).lower()][-1]

with open(target, "r", encoding="utf-8") as f:
    data = json.load(f)

print("Archivo:", os.path.basename(target))
if isinstance(data, dict):
    print("Claves JSON:", {k: len(v) if isinstance(v, (list, dict)) else type(v).__name__ for k, v in data.items()})

listas = [v for v in (data.values() if isinstance(data, dict) else [data]) if isinstance(v, list)]
dispositivos = []
enlaces = []
for lst in listas:
    if lst and isinstance(lst[0], dict):
        s_all = json.dumps(lst)
        if "169.254." in s_all or "puertos" in s_all or "ports" in s_all:
            dispositivos = lst
        else:
            enlaces = lst

apipa_hosts = []
by_name = {}

for eq in dispositivos:
    if not isinstance(eq, dict):
        continue
    name = eq.get("nombre") or eq.get("name") or eq.get("hostname") or ""
    model = eq.get("modelo") or eq.get("model") or eq.get("tipo") or ""
    by_name[name] = eq
    puertos = eq.get("puertos") or eq.get("ports") or eq.get("interfaces") or []
    p_iter = puertos if isinstance(puertos, list) else (list(puertos.values()) if isinstance(puertos, dict) else [])
    for p in p_iter:
        if not isinstance(p, dict):
            continue
        ip = str(p.get("ip") or p.get("ipAddress") or p.get("ipv4") or "")
        if "169.254." in ip:
            p_name = p.get("nombre") or p.get("name") or p.get("interfaz") or ""
            apipa_hosts.append((name, model, p_name, ip))

print(f"\nTotal hosts APIPA: {len(apipa_hosts)}")
for h in apipa_hosts:
    print(" -", h)

apipa_names = {h[0] for h in apipa_hosts}
print("\nEnlaces de hosts APIPA (primeros 15):")
shown = 0
for lk in enlaces:
    s = json.dumps(lk, ensure_ascii=False)
    if any(n and n in s for n in apipa_names):
        print(" *", s)
        shown += 1
        if shown >= 15:
            break

objetivos = ["Campus_Central", "SW_Core_Central", "SW_Escolares_Cen", "SW_RH_Cen", "SW_Juridico_Cen", "SW_Difusion_Cen"]
for clave in objetivos:
    if clave in by_name:
        eq = by_name[clave]
        print(f"\n=== {clave} (claves: {list(eq.keys())}) ===")
        for k, v in eq.items():
            if k in ("nombre", "name", "modelo", "model"):
                continue
            txt = json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else str(v)
            for line in txt.splitlines():
                if any(w in line for w in ["interface", "switchport", "ip address", "vlan", "dhcp", "helper", "access-group", "encapsulation", "shutdown", "routing", "snooping", "120.10", "Gigabit", "FastEthernet", "Vlan"]):
                    print("  ", line[:220])
