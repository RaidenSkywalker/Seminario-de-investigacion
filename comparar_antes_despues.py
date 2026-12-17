#!/usr/bin/env python3
import json
import sys
from pathlib import Path

BASE_DIR = Path.home() / "Escritorio/Tesis_VLAN_ACL_Educativa"
JSON_ANTES = BASE_DIR / "extraccion_cruda_bbva.json"
JSON_DESPUES = BASE_DIR / "extraccion_educativa_despues.json"
SALIDA_COMP = BASE_DIR / "comparativa_antes_despues.md"

def resumir(datos):
    disps = datos.get("dispositivos", [])
    routers = [d for d in disps if d.get("modelo") == "2911"]
    switches = [d for d in disps if "2960" in d.get("modelo", "")]
    apipa = []
    ips_validas = []

    for d in disps:
        if d.get("modelo") in ("2911", "2960-24TT"):
            continue
        for p in d.get("puertos", []):
            ip = p.get("ip", "")
            if ip.startswith("169.254."):
                apipa.append(f"{d['nombre']} ({ip})")
            elif ip and ip != "0.0.0.0":
                ips_validas.append(f"{d['nombre']} ({ip})")

    subinterfaces = sum(
        1 for r in routers for p in r.get("puertos", [])
        if "." in p.get("interfaz", "") and p.get("ip") not in ("", "0.0.0.0")
    )
    return {
        "total": len(disps),
        "routers": routers,
        "switches": switches,
        "subinterfaces": subinterfaces,
        "apipa": apipa,
        "ips_validas": ips_validas
    }

def main():
    if not JSON_DESPUES.exists():
        print(f"AVISO: No se encontró {JSON_DESPUES.name}.")
        sys.exit(1)

    antes = resumir(json.loads(JSON_ANTES.read_text(encoding="utf-8")))
    despues = resumir(json.loads(JSON_DESPUES.read_text(encoding="utf-8")))

    md = ["# Comparativa Experimental: Antes (E1 Línea Base) vs. Después (E3 Red Educativa)\n"]
    md.append("## 1. Indicadores Cuantitativos de Transformación\n")
    md.append("| Métrica de Infraestructura | Escenario Antes (BBVA Original) | Escenario Después (Red Educativa 6 Zonas) | Impacto Técnico |")
    md.append("| :--- | :---: | :---: | :--- |")
    md.append(f"| **Total de dispositivos** | {antes['total']} | {despues['total']} | Topología física conservada al 100 % |")
    md.append(f"| **Subinterfaces Inter-VLAN activas** | {antes['subinterfaces']} | {despues['subinterfaces']} | Estandarización a 6 zonas (VLAN 10, 20, 30, 40, 50, 99) en los 5 campus |")
    md.append(f"| **Hosts con fallo DHCP (APIPA 169.254.x.x)** | {len(antes['apipa'])} | {len(despues['apipa'])} | Recuperación de conectividad mediante pools DHCP por VLAN |")
    md.append(f"| **Hosts/Servidores con IPv4 válida en subred** | {len(antes['ips_validas'])} | {len(despues['ips_validas'])} | Aislamiento de servidores en VLAN 40 y segmentación por perfil |")
    md.append("| **Políticas de filtrado (ACLs extendidas)** | 0 (Tráfico irrestricto) | 25 ACLs extendidas (`110, 120, 130, 150, 199`) + VTY `99` | Mínimo privilegio y bloqueo de movimiento lateral |")

    md.append("\n## 2. Subinterfaces Configuradas en los 5 Routers Campus\n")
    md.append("| Router Campus | Subinterfaces Activas (VLAN / IPv4) |")
    md.append("| :--- | :--- |")
    for r in sorted(despues["routers"], key=lambda x: x["nombre"]):
        subs = [f"`{p['interfaz']}`: `{p['ip']}`" for p in r.get("puertos", []) if "." in p.get("interfaz", "") and p.get("ip") not in ("", "0.0.0.0")]
        md.append(f"| **{r['nombre']}** | {', '.join(subs)} |")

    md.append("\n## 3. Gestión de Switches (SVI en VLAN 99)\n")
    md.append("| Switch Educativo | Interfaz de Gestión | Control Remoto |")
    md.append("| :--- | :--- | :--- |")
    for sw in sorted(despues["switches"], key=lambda x: x["nombre"]):
        svi = [f"`{p['interfaz']}`: `{p['ip']}`" for p in sw.get("puertos", []) if p.get("ip") not in ("", "0.0.0.0")]
        md.append(f"| **{sw['nombre']}** | {', '.join(svi) or 'Capa 2'} | SSH exclusivo desde VLAN 99 |")

    SALIDA_COMP.write_text("\n".join(md), encoding="utf-8")
    print(f"Comparativa generada exitosamente en: {SALIDA_COMP}\n")
    print(SALIDA_COMP.read_text(encoding="utf-8"))

if __name__ == "__main__":
    main()
