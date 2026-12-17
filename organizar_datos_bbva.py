#!/usr/bin/env python3
import json
from collections import defaultdict
from pathlib import Path

ARCHIVO_JSON = Path.home() / "Descargas/extraccion_cruda_bbva.json"
SALIDA_MD = Path.home() / "Descargas/analisis_topologia_bbva.md"

MODELOS_ROUTER = ("2911", "1941", "2811", "2901", "4321", "4331", "Router", "ISR")
MODELOS_SWITCH = ("2960", "3560", "3650", "Switch", "IE-2000")

def clasificar_equipo(modelo: str) -> str:
    m = modelo.lower()
    if any(k.lower() in m for k in MODELOS_ROUTER):
        return "Router"
    if any(k.lower() in m for k in MODELOS_SWITCH):
        return "Switch"
    return "Host / Servidor / IoT"

def main():
    datos = json.loads(ARCHIVO_JSON.read_text(encoding="utf-8"))
    dispositivos = datos.get("dispositivos", [])
    conexiones = datos.get("conexiones", [])

    routers, switches, finales = [], [], []
    for d in dispositivos:
        tipo = clasificar_equipo(d.get("modelo", ""))
        if tipo == "Router":
            routers.append(d)
        elif tipo == "Switch":
            switches.append(d)
        else:
            finales.append(d)

    # Mapa rápido de conexiones por dispositivo
    vecinos = defaultdict(list)
    for c in conexiones:
        vecinos[c["origen_equipo"]].append(f"{c['origen_puerto']} -> {c['destino_equipo']} ({c['destino_puerto']})")
        vecinos[c["destino_equipo"]].append(f"{c['destino_puerto']} -> {c['origen_equipo']} ({c['origen_puerto']})")

    md = ["# Análisis Estructurado de Topología — BBVA.v4.pkt\n"]
    md.append("## 1. Inventario General\n")
    md.append(f"- **Routers:** {len(routers)}")
    md.append(f"- **Switches:** {len(switches)}")
    md.append(f"- **Hosts, Servidores e IoT:** {len(finales)}")
    md.append(f"- **Enlaces físicos/lógicos:** {len(conexiones)}\n")

    md.append("## 2. Routers Detectados (Interfaces IP y Enlaces)\n")
    md.append("| Router | Modelo | Interfaces Configuradas (IP / Máscara) | Conexiones |")
    md.append("| :--- | :--- | :--- | :--- |")
    for r in sorted(routers, key=lambda x: x["nombre"]):
        ips = [
            f"{p['interfaz']}: `{p['ip']}` / `{p['mascara']}` ({p['estado']})"
            for p in r.get("puertos", [])
            if p.get("ip") not in ("", "0.0.0.0", None)
        ]
        enlaces_txt = "<br>".join(vecinos[r["nombre"]]) or "-"
        md.append(f"| **{r['nombre']}** | {r['modelo']} | {'<br>'.join(ips) or 'Sin IP'} | {enlaces_txt} |")

    md.append("\n## 3. Switches Detectados y Puertos Conectados\n")
    md.append("| Switch | Modelo | IP Gestión | Enlaces Conectados |")
    md.append("| :--- | :--- | :--- | :--- |")
    for sw in sorted(switches, key=lambda x: x["nombre"]):
        ips = [
            f"{p['interfaz']}: `{p['ip']}`"
            for p in sw.get("puertos", [])
            if p.get("ip") not in ("", "0.0.0.0", None)
        ]
        enlaces_txt = "<br>".join(vecinos[sw["nombre"]]) or "-"
        md.append(f"| **{sw['nombre']}** | {sw['modelo']} | {', '.join(ips) or 'Capa 2'} | {enlaces_txt} |")

    md.append("\n## 4. Segmentos de Red (Subredes Detectadas en Hosts y Servidores)\n")
    redes = defaultdict(list)
    for h in finales:
        puertos_validos = [p for p in h.get("puertos", []) if p.get("ip") not in ("", "0.0.0.0", None)]
        if not puertos_validos:
            redes["Sin IP estática / DHCP"].append(f"{h['nombre']} ({h['modelo']})")
        else:
            for p in puertos_validos:
                prefijo = ".".join(p["ip"].split(".")[:3]) + ".0"
                redes[prefijo].append(
                    f"{h['nombre']} (`{p['ip']}`, GW: `{h.get('gateway_host') or '-'}`, DNS: `{h.get('dns_host') or '-'}`)"
                )

    md.append("| Subred (/24 aprox.) | Cantidad | Dispositivos en el Segmento |")
    md.append("| :--- | :--- | :--- |")
    for red, lista in sorted(redes.items()):
        muestra = "<br>".join(lista[:12]) + (f"<br>_...y {len(lista)-12} más_" if len(lista) > 12 else "")
        md.append(f"| `{red}` | {len(lista)} | {muestra} |")

    SALIDA_MD.write_text("\n".join(md), encoding="utf-8")
    print(f"Reporte generado en: {SALIDA_MD}")
    print(f"Routers: {len(routers)} | Switches: {len(switches)} | Hosts/IoT: {len(finales)} | Subredes: {len(redes)}")

if __name__ == "__main__":
    main()
