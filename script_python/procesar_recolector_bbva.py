
#!/usr/bin/env python3
import json
import re
from pathlib import Path

ARCHIVO_JSON = Path.home() / "Descargas/extraccion_cruda_bbva.json"
SALIDA_MD = Path.home() / "Descargas/inventario_completo_bbva.md"
SALIDA_IOS = Path.home() / "Descargas/configuraciones_ios_bbva.txt"

def analizar_cli(texto_cli: str) -> dict:
    vlans = re.findall(r"^(\d+)\s+(\S+)\s+active", texto_cli, re.MULTILINE)
    vlans_fmt = [f"VLAN {vid} ({nombre})" for vid, nombre in vlans]
    acls = re.findall(r"(?:ip access-list (?:extended|standard)|access-list)\s+(\S+)", texto_cli)
    acls_unicas = sorted(set(acls))
    ospf = re.findall(r"router ospf (\d+)", texto_cli)
    rutas_estaticas = re.findall(r"^ip route\s+(.+)$", texto_cli, re.MULTILINE)

    enrutamiento = []
    if ospf:
        enrutamiento.append(f"OSPF ({', '.join(set(ospf))})")
    if rutas_estaticas:
        enrutamiento.append(f"{len(rutas_estaticas)} ruta(s) estática(s)")

    return {
        "vlans": ", ".join(vlans_fmt) if vlans_fmt else "-",
        "acls": ", ".join(acls_unicas) if acls_unicas else "Ninguna",
        "enrutamiento": ", ".join(enrutamiento) if enrutamiento else "Capa 2 / Sin rutas",
    }

def main():
    datos = json.loads(ARCHIVO_JSON.read_text(encoding="utf-8"))
    dispositivos = datos.get("dispositivos", [])
    conexiones = datos.get("conexiones", [])

    equipos_red = [d for d in dispositivos if d.get("cli_salida")]
    equipos_finales = [d for d in dispositivos if not d.get("cli_salida")]

    md = ["# Levantamiento Técnico Completo — Proyecto BBVA (Packet Tracer)\n"]
    md.append("## 1. Resumen General de la Topología\n")
    md.append(f"- **Total de dispositivos detectados:** {len(dispositivos)}")
    md.append(f"- **Dispositivos de red (Routers / Switches):** {len(equipos_red)}")
    md.append(f"- **Dispositivos finales (PCs, Servidores, IoT, Nubes):** {len(equipos_finales)}")
    md.append(f"- **Total de enlaces conectados:** {len(conexiones)}\n")

    md.append("## 2. Matriz de Conexiones (Enlaces de Red)\n")
    md.append("| # | Equipo Origen | Puerto Origen | Equipo Destino | Puerto Destino |")
    md.append("| :--- | :--- | :--- | :--- | :--- |")
    for idx, c in enumerate(conexiones, 1):
        md.append(f"| {idx} | {c['origen_equipo']} | {c['origen_puerto']} | {c['destino_equipo']} | {c['destino_puerto']} |")

    md.append("\n## 3. Routers y Switches (Interfaces, VLANs, Enrutamiento y ACLs)\n")
    md.append("| Equipo | Modelo | Coordenadas (X,Y) | Interfaces con IP | VLANs Detectadas | Enrutamiento | ACLs |")
    md.append("| :--- | :--- | :--- | :--- | :--- | :--- | :--- |")

    respaldo_cli = []
    for eq in sorted(equipos_red, key=lambda x: (x["coord_x"], x["nombre"])):
        analisis = analizar_cli(eq["cli_salida"])
        ips = [f"{p['interfaz']}: {p['ip']} ({p['mascara']})" for p in eq["puertos"] if p.get("ip")]
        ips_txt = "<br>".join(ips) if ips else "Sin IP directa"
        coords = f"({eq['coord_x']}, {eq['coord_y']})"
        md.append(f"| {eq['nombre']} | {eq['modelo']} | {coords} | {ips_txt} | {analisis['vlans']} | {analisis['enrutamiento']} | {analisis['acls']} |")
        respaldo_cli.append(f"{'='*75}\nDISPOSITIVO: {eq['nombre']} | MODELO: {eq['modelo']} | POSICIÓN: {coords}\n{'='*75}\n{eq['cli_salida']}\n")

    md.append("\n## 4. Dispositivos Finales y Servidores (Ordenados por ubicación en el plano)\n")
    md.append("| Equipo | Modelo | Coordenadas (X,Y) | Interfaz | IPv4 | Máscara | Gateway | DNS |")
    md.append("| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |")

    for eq in sorted(equipos_finales, key=lambda x: (x["coord_x"], x["coord_y"], x["nombre"])):
        coords = f"({eq['coord_x']}, {eq['coord_y']})"
        puertos_ip = [p for p in eq["puertos"] if p.get("ip")]
        if not puertos_ip:
            md.append(f"| {eq['nombre']} | {eq['modelo']} | {coords} | - | Sin IP / DHCP | - | {eq['gateway_host'] or '-'} | {eq['dns_host'] or '-'} |")
        else:
            for p in puertos_ip:
                md.append(f"| {eq['nombre']} | {eq['modelo']} | {coords} | {p['interfaz']} | {p['ip']} | {p['mascara']} | {eq['gateway_host'] or '-'} | {eq['dns_host'] or '-'} |")

    SALIDA_MD.write_text("\n".join(md), encoding="utf-8")
    SALIDA_IOS.write_text("\n".join(respaldo_cli), encoding="utf-8")
    print(f"Listo: {len(equipos_red)} equipos de red y {len(equipos_finales)} dispositivos finales procesados.")

if __name__ == "__main__":
    main()
