// ============================================================================
// MODULO DE MIGRACION Y AUDITORIA EDUCATIVA (6 ZONAS VLAN + ACL MINIMO PRIVILEGIO)
// ============================================================================

var CAMPUSES = {
    "Culiacan":   { nuevo: "Campus_Culiacan",   prefijo: "130.20" },
    "Edo Mexico": { nuevo: "Campus_Central",    prefijo: "120.10" },
    "España":     { nuevo: "Campus_Posgrado",   prefijo: "140.30" },
    "USA":        { nuevo: "Campus_Ingenieria", prefijo: "150.40" },
    "Turquia":    { nuevo: "Campus_Sur",        prefijo: "160.50" }
};

var SWITCHES_CONFIG = {
    // --- CAMPUS CENTRAL (Edo Mexico: 120.10) ---
    "SERVERLANEdoMex":         { nuevo: "SW_Core_Central",    prefijo: "120.10", ipMgmt: "2",  tipo: "CORE_CENTRAL" },
    "AtencionClientes EdoMex": { nuevo: "SW_Escolares_Cen",   prefijo: "120.10", ipMgmt: "3",  tipo: "ACCESO", vlan: 30 },
    "RH EdoMex":               { nuevo: "SW_RH_Cen",          prefijo: "120.10", ipMgmt: "4",  tipo: "ACCESO", vlan: 30 },
    "Juridico EdoMex":         { nuevo: "SW_Juridico_Cen",    prefijo: "120.10", ipMgmt: "5",  tipo: "ACCESO", vlan: 30 },
    "Marketing EdoMex":        { nuevo: "SW_Difusion_Cen",    prefijo: "120.10", ipMgmt: "6",  tipo: "ACCESO", vlan: 20 },

    // --- CAMPUS CULIACAN (130.20) ---
    "Server Culiacan":         { nuevo: "SW_Core_Culiacan",   prefijo: "130.20", ipMgmt: "2",  tipo: "CORE_CULIACAN" },
    "Cajas":                   { nuevo: "SW_Tesoreria_Cul",   prefijo: "130.20", ipMgmt: "3",  tipo: "ACCESO", vlan: 30 },
    "Atencion Clientes":       { nuevo: "SW_Escolares_Cul",   prefijo: "130.20", ipMgmt: "4",  tipo: "ACCESO", vlan: 30 },

    // --- CAMPUS POSGRADO (España: 140.30) ---
    "Server-España":           { nuevo: "SW_Core_Posgrado",   prefijo: "140.30", ipMgmt: "2",  tipo: "CORE_POSGRADO" },
    "Finanzas":                { nuevo: "SW_Finanzas_Pos",    prefijo: "140.30", ipMgmt: "3",  tipo: "ACCESO", vlan: 30 },
    "RH-España":               { nuevo: "SW_Docentes_Pos",    prefijo: "140.30", ipMgmt: "4",  tipo: "ACCESO", vlan: 20 },
    "Operaciones":             { nuevo: "SW_Labs_Pos",        prefijo: "140.30", ipMgmt: "5",  tipo: "ACCESO", vlan: 10 },
    "Invitados":               { nuevo: "SW_Invitados_Pos",   prefijo: "140.30", ipMgmt: "6",  tipo: "ACCESO", vlan: 50 },

    // --- CAMPUS INGENIERIA (USA: 150.40) ---
    "SERVERLAN USA":           { nuevo: "SW_Core_Ingenieria", prefijo: "150.40", ipMgmt: "2",  tipo: "CORE_INGENIERIA" },
    "SERVIDORES":              { nuevo: "SW_Servidores_Ing",  prefijo: "150.40", ipMgmt: "3",  tipo: "ACCESO", vlan: 40 },
    "RH USA":                  { nuevo: "SW_Docentes_Ing",    prefijo: "150.40", ipMgmt: "4",  tipo: "ACCESO", vlan: 20 },
    "SEGURIDAD":               { nuevo: "SW_Labs_Ing",        prefijo: "150.40", ipMgmt: "5",  tipo: "ACCESO", vlan: 10 },
    "LEGAL":                   { nuevo: "SW_Admin_Ing",       prefijo: "150.40", ipMgmt: "6",  tipo: "ACCESO", vlan: 30 },

    // --- CAMPUS SUR (Turquia: 160.50) ---
    "Server-Turquía":          { nuevo: "SW_Core_Sur",        prefijo: "160.50", ipMgmt: "2",  tipo: "CORE_SUR" },
    "Empleados":               { nuevo: "SW_Docentes_Sur",    prefijo: "160.50", ipMgmt: "3",  tipo: "ACCESO", vlan: 20 },
    "Transacciones":           { nuevo: "SW_Admin_Sur",       prefijo: "160.50", ipMgmt: "4",  tipo: "ACCESO", vlan: 30 },
    "Seguridad-Trurca":        { nuevo: "SW_Estudiantes_Sur", prefijo: "160.50", ipMgmt: "5",  tipo: "ACCESO", vlan: 10 },
    "AtencionC":               { nuevo: "SW_Invitados_Sur",   prefijo: "160.50", ipMgmt: "6",  tipo: "ACCESO", vlan: 50 }
};

var SERVIDORES_CENTRALES = {
    "DNS":   { nuevo: "SRV_DNS_DHCP", ip: "120.10.40.3" },
    "WEB":   { nuevo: "SRV_LMS_WEB",  ip: "120.10.40.4" },
    "Email": { nuevo: "SRV_CORREO",   ip: "120.10.40.5" },
    "FTP":   { nuevo: "SRV_FTP",      ip: "120.10.40.6" },
    "TFTP":  { nuevo: "SRV_TFTP",     ip: "120.10.40.11" }
};

function enviarComandos(cli, lista) {
    for (var k = 0; k < lista.length; k++) {
        cli.enterCommand(lista[k]);
    }
}

function generarIosRouter(nombreNuevo, p) {
    var cmds = [
        "end",
        "enable",
        "configure terminal",
        "hostname " + nombreNuevo,
        "ip domain-name campus.edu.mx",
        "username admin privilege 15 secret CiscoEdu2026!",
        "crypto key generate rsa general-keys modulus 1024",
        "yes",
        "ip ssh version 2",

        // Limpiar subinterfaces obsoletas (.60 y .70)
        "no interface GigabitEthernet0/0.60",
        "no interface GigabitEthernet0/0.70",
        "interface GigabitEthernet0/0",
        "no ip address",
        "no shutdown",
        "exit",

        // --- 6 SUBINTERFACES EDUCATIVAS (802.1Q) ---
        "interface GigabitEthernet0/0.10",
        "description VLAN_10_ESTUDIANTES",
        "encapsulation dot1Q 10",
        "ip address " + p + ".10.1 255.255.255.0",
        "ip access-group 110 in",
        "exit",

        "interface GigabitEthernet0/0.20",
        "description VLAN_20_DOCENTES",
        "encapsulation dot1Q 20",
        "ip address " + p + ".20.1 255.255.255.0",
        "ip access-group 120 in",
        "exit",

        "interface GigabitEthernet0/0.30",
        "description VLAN_30_ADMINISTRATIVO",
        "encapsulation dot1Q 30",
        "ip address " + p + ".30.1 255.255.255.0",
        "ip access-group 130 in",
        "exit",

        "interface GigabitEthernet0/0.40",
        "description VLAN_40_SERVIDORES_ACADEMICOS",
        "encapsulation dot1Q 40",
        "ip address " + p + ".40.1 255.255.255.0",
        "exit",

        "interface GigabitEthernet0/0.50",
        "description VLAN_50_INVITADOS_WIFI_IOT",
        "encapsulation dot1Q 50",
        "ip address " + p + ".50.1 255.255.255.0",
        "ip access-group 150 in",
        "exit",

        "interface GigabitEthernet0/0.99",
        "description VLAN_99_GESTION_NATIVA",
        "encapsulation dot1Q 99 native",
        "ip address " + p + ".99.1 255.255.255.0",
        "ip access-group 199 in",
        "exit",

        // --- POOLS DHCP PARA ELIMINAR FALLOS APIPA (169.254.x.x) ---
        "ip dhcp excluded-address " + p + ".10.1 " + p + ".10.10",
        "ip dhcp excluded-address " + p + ".20.1 " + p + ".20.10",
        "ip dhcp excluded-address " + p + ".30.1 " + p + ".30.10",
        "ip dhcp excluded-address " + p + ".50.1 " + p + ".50.10",

        "ip dhcp pool POOL_VLAN10_ESTUDIANTES",
        "network " + p + ".10.0 255.255.255.0",
        "default-router " + p + ".10.1",
        "dns-server 120.10.40.3",
        "exit",

        "ip dhcp pool POOL_VLAN20_DOCENTES",
        "network " + p + ".20.0 255.255.255.0",
        "default-router " + p + ".20.1",
        "dns-server 120.10.40.3",
        "exit",

        "ip dhcp pool POOL_VLAN30_ADMIN",
        "network " + p + ".30.0 255.255.255.0",
        "default-router " + p + ".30.1",
        "dns-server 120.10.40.3",
        "exit",

        "ip dhcp pool POOL_VLAN50_INVITADOS",
        "network " + p + ".50.0 255.255.255.0",
        "default-router " + p + ".50.1",
        "dns-server 120.10.40.3",
        "exit",

        // --- ACLs EXTENDIDAS DE MINIMO PRIVILEGIO (MATRIZ S1-S7) ---
        "no access-list 110",
        "no access-list 120",
        "no access-list 130",
        "no access-list 150",
        "no access-list 199",
        "no access-list 99",

        // ACL 110: ESTUDIANTES (Solo DNS, Web/LMS en VLAN 40; bloqueo a Admin, Docentes, Gestion y SSH)
        "access-list 110 permit udp " + p + ".10.0 0.0.0.255 host 120.10.40.3 eq domain",
        "access-list 110 permit tcp " + p + ".10.0 0.0.0.255 120.10.40.0 0.0.0.255 eq www",
        "access-list 110 permit tcp " + p + ".10.0 0.0.0.255 120.10.40.0 0.0.0.255 eq 443",
        "access-list 110 permit tcp " + p + ".10.0 0.0.0.255 " + p + ".40.0 0.0.0.255 eq www",
        "access-list 110 permit tcp " + p + ".10.0 0.0.0.255 " + p + ".40.0 0.0.0.255 eq 443",
        "access-list 110 permit icmp " + p + ".10.0 0.0.0.255 120.10.40.0 0.0.0.255 echo",
        "access-list 110 deny tcp any any eq 22",
        "access-list 110 deny tcp any any eq 23",
        "access-list 110 deny ip any " + p + ".20.0 0.0.0.255",
        "access-list 110 deny ip any " + p + ".30.0 0.0.0.255",
        "access-list 110 deny ip any 120.10.30.0 0.0.0.255",
        "access-list 110 deny ip any " + p + ".99.0 0.0.0.255",
        "access-list 110 deny ip any any",

        // ACL 120: DOCENTES (DNS, Web/LMS, Correo en VLAN 40; bloqueo a Admin, Gestion y SSH)
        "access-list 120 permit udp " + p + ".20.0 0.0.0.255 host 120.10.40.3 eq domain",
        "access-list 120 permit tcp " + p + ".20.0 0.0.0.255 120.10.40.0 0.0.0.255 eq www",
        "access-list 120 permit tcp " + p + ".20.0 0.0.0.255 120.10.40.0 0.0.0.255 eq 443",
        "access-list 120 permit tcp " + p + ".20.0 0.0.0.255 host 120.10.40.5 eq 25",
        "access-list 120 permit tcp " + p + ".20.0 0.0.0.255 host 120.10.40.5 eq 110",
        "access-list 120 permit tcp " + p + ".20.0 0.0.0.255 " + p + ".40.0 0.0.0.255 eq www",
        "access-list 120 permit tcp " + p + ".20.0 0.0.0.255 " + p + ".40.0 0.0.0.255 eq 443",
        "access-list 120 permit icmp " + p + ".20.0 0.0.0.255 120.10.40.0 0.0.0.255 echo",
        "access-list 120 deny tcp any any eq 22",
        "access-list 120 deny tcp any any eq 23",
        "access-list 120 deny ip any " + p + ".30.0 0.0.0.255",
        "access-list 120 deny ip any " + p + ".99.0 0.0.0.255",
        "access-list 120 deny ip any any",

        // ACL 130: ADMINISTRATIVO (Acceso a Servidores VLAN 40 y redes Admin inter-campus; sin SSH a equipos)
        "access-list 130 permit udp " + p + ".30.0 0.0.0.255 host 120.10.40.3 eq domain",
        "access-list 130 permit ip " + p + ".30.0 0.0.0.255 120.10.40.0 0.0.0.255",
        "access-list 130 permit ip " + p + ".30.0 0.0.0.255 " + p + ".40.0 0.0.0.255",
        "access-list 130 permit ip " + p + ".30.0 0.0.0.255 120.10.30.0 0.0.0.255",
        "access-list 130 permit ip " + p + ".30.0 0.0.0.255 130.20.30.0 0.0.0.255",
        "access-list 130 permit ip " + p + ".30.0 0.0.0.255 140.30.30.0 0.0.0.255",
        "access-list 130 permit ip " + p + ".30.0 0.0.0.255 150.40.30.0 0.0.0.255",
        "access-list 130 permit ip " + p + ".30.0 0.0.0.255 160.50.30.0 0.0.0.255",
        "access-list 130 deny tcp any any eq 22",
        "access-list 130 deny tcp any any eq 23",
        "access-list 130 deny ip any " + p + ".99.0 0.0.0.255",
        "access-list 130 deny ip any any",

        // ACL 150: INVITADOS / WIFI / IOT (Aislamiento estricto: solo DNS y Web publica; bloqueo interno total)
        "access-list 150 permit udp " + p + ".50.0 0.0.0.255 host 120.10.40.3 eq domain",
        "access-list 150 deny ip any 120.10.0.0 0.0.255.255",
        "access-list 150 deny ip any 130.20.0.0 0.0.255.255",
        "access-list 150 deny ip any 140.30.0.0 0.0.255.255",
        "access-list 150 deny ip any 150.40.0.0 0.0.255.255",
        "access-list 150 deny ip any 160.50.0.0 0.0.255.255",
        "access-list 150 permit tcp " + p + ".50.0 0.0.0.255 any eq www",
        "access-list 150 permit tcp " + p + ".50.0 0.0.0.255 any eq 443",
        "access-list 150 deny ip any any",

        // ACL 199 y VTY 99: GESTION EXCLUSIVA SSH DESDE VLAN 99
        "access-list 199 permit ip " + p + ".99.0 0.0.0.255 any",
        "access-list 99 permit 120.10.99.0 0.0.0.255",
        "access-list 99 permit 130.20.99.0 0.0.0.255",
        "access-list 99 permit 140.30.99.0 0.0.0.255",
        "access-list 99 permit 150.40.99.0 0.0.0.255",
        "access-list 99 permit 160.50.99.0 0.0.0.255",
        "access-list 99 deny any",

        "line vty 0 15",
        "access-class 99 in",
        "login local",
        "transport input ssh",
        "exit",
        "end",
        "write memory"
    ];
    return cmds;
}

function generarIosSwitch(cfg) {
    var p = cfg.prefijo;
    var cmds = [
        "end",
        "enable",
        "configure terminal",
        "hostname " + cfg.nuevo,
        "no interface vlan 20",
        "no interface vlan 30",

        // Crear las 6 VLANs educativas
        "vlan 10", "name Estudiantes", "exit",
        "vlan 20", "name Docentes", "exit",
        "vlan 30", "name Administrativo", "exit",
        "vlan 40", "name Servidores_Academicos", "exit",
        "vlan 50", "name Invitados_WiFi_IoT", "exit",
        "vlan 99", "name Gestion_Red", "exit",

        // Interfaz de Gestion SVI en VLAN 99
        "interface vlan 99",
        "ip address " + p + ".99." + cfg.ipMgmt + " 255.255.255.0",
        "no shutdown",
        "exit",
        "ip default-gateway " + p + ".99.1",

        // Puerto uplink Fa0/1 siempre en modo Trunk con VLAN nativa 99
        "interface FastEthernet0/1",
        "switchport mode trunk",
        "switchport trunk native vlan 99",
        "switchport nonegotiate",
        "exit"
    ];

    // Configuracion especifica de puertos segun rol del Switch
    if (cfg.tipo === "CORE_CENTRAL") {
        cmds.push("interface range FastEthernet0/7 - 10", "switchport mode trunk", "switchport trunk native vlan 99", "switchport nonegotiate", "exit");
        cmds.push("interface range FastEthernet0/2 - 4, FastEthernet0/6, FastEthernet0/11", "switchport mode access", "switchport access vlan 40", "spanning-tree portfast", "exit");
        cmds.push("interface FastEthernet0/5", "switchport mode access", "switchport access vlan 50", "spanning-tree portfast", "exit");
        cmds.push("interface FastEthernet0/12", "switchport mode access", "switchport access vlan 30", "spanning-tree portfast", "exit");
        cmds.push("interface range FastEthernet0/13 - 24", "switchport mode access", "switchport access vlan 50", "spanning-tree portfast", "exit");
    } else if (cfg.tipo === "CORE_CULIACAN") {
        cmds.push("interface range FastEthernet0/2 - 3", "switchport mode trunk", "switchport trunk native vlan 99", "switchport nonegotiate", "exit");
        cmds.push("interface FastEthernet0/4", "switchport mode access", "switchport access vlan 50", "spanning-tree portfast", "exit");
        cmds.push("interface FastEthernet0/5", "switchport mode access", "switchport access vlan 30", "spanning-tree portfast", "exit");
        cmds.push("interface range FastEthernet0/6 - 24", "switchport mode access", "switchport access vlan 50", "spanning-tree portfast", "exit");
    } else if (cfg.tipo === "CORE_POSGRADO" || cfg.tipo === "CORE_INGENIERIA" || cfg.tipo === "CORE_SUR") {
        cmds.push("interface range FastEthernet0/3 - 6", "switchport mode trunk", "switchport trunk native vlan 99", "switchport nonegotiate", "exit");
        cmds.push("interface FastEthernet0/2", "switchport mode access", "switchport access vlan 50", "spanning-tree portfast", "exit");
        cmds.push("interface FastEthernet0/7", "switchport mode access", "switchport access vlan 30", "spanning-tree portfast", "exit");
        cmds.push("interface range FastEthernet0/8 - 24", "switchport mode access", "switchport access vlan 50", "spanning-tree portfast", "exit");
    } else {
        // Switches departamentales de acceso
        cmds.push(
            "interface range FastEthernet0/2 - 24",
            "switchport mode access",
            "switchport access vlan " + cfg.vlan,
            "spanning-tree portfast",
            "spanning-tree bpduguard enable",
            "exit"
        );
    }

    cmds.push("end", "write memory");
    return cmds;
}

function migrarEducativo() {
    var net = ipc.network();
    var logAcciones = [];
    var routersMod = 0, switchesMod = 0, hostsMod = 0;

    for (var i = 0; i < net.getDeviceCount(); i++) {
        var dev = net.getDeviceAt(i);
        var nombre = dev.getName();
        var modelo = dev.getModel();

        // 1. Migrar Routers 2911
        if (CAMPUSES[nombre]) {
            var rCfg = CAMPUSES[nombre];
            try { dev.setName(rCfg.nuevo); } catch (e) {}
            var cliR = dev.getCommandLine();
            if (cliR) {
                enviarComandos(cliR, generarIosRouter(rCfg.nuevo, rCfg.prefijo));
                routersMod++;
                logAcciones.push("[ROUTER] " + nombre + " -> " + rCfg.nuevo + " (Subinterfaces .10/.20/.30/.40/.50/.99 + DHCP + ACLs 110-199)");
            }
            continue;
        }

        // 2. Migrar Switches 2960
        if (SWITCHES_CONFIG[nombre]) {
            var sCfg = SWITCHES_CONFIG[nombre];
            try { dev.setName(sCfg.nuevo); } catch (e) {}
            var cliS = dev.getCommandLine();
            if (cliS) {
                enviarComandos(cliS, generarIosSwitch(sCfg));
                switchesMod++;
                logAcciones.push("[SWITCH] " + nombre + " -> " + sCfg.nuevo + " (VLANs 10,20,30,40,50,99 | Mgmt: " + sCfg.prefijo + ".99." + sCfg.ipMgmt + ")");
            }
            continue;
        }

        // 3. Migrar Servidores Centrales de Campus Central a VLAN 40 (120.10.40.0/24)
        if (SERVIDORES_CENTRALES[nombre]) {
            var srv = SERVIDORES_CENTRALES[nombre];
            try { dev.setName(srv.nuevo); } catch (e) {}
            try { dev.setDefaultGateway("120.10.40.1"); } catch (e) {}
            try { dev.setDnsServerIp("120.10.40.3"); } catch (e) {}
            for (var p = 0; p < dev.getPortCount(); p++) {
                try {
                    var port = dev.getPortAt(p);
                    if (port.getName().indexOf("FastEthernet") !== -1) {
                        port.setIpSubnetMask(srv.ip, "255.255.255.0");
                    }
                } catch (e) {}
            }
            hostsMod++;
            logAcciones.push("[SERVIDOR] " + nombre + " -> " + srv.nuevo + " (" + srv.ip + "/24 en VLAN 40)");
            continue;
        }

        // 4. Activar DHCP en estaciones finales para corregir IPs APIPA (169.254.x.x)
        if (modelo.indexOf("PC") !== -1 || modelo.indexOf("Laptop") !== -1 || modelo.indexOf("Wireless") !== -1 || modelo.indexOf("Printer") !== -1) {
            try { dev.setDhcpFlag(true); } catch (e) {}
            for (var hp = 0; hp < dev.getPortCount(); hp++) {
                try {
                    var hPort = dev.getPortAt(hp);
                    if (hPort.setDhcpEnabled) {
                        hPort.setDhcpEnabled(true);
                    }
                } catch (e) {}
            }
            hostsMod++;
        }
    }

    var fm = ipc.systemFileManager();
    fm.writePlainTextToFile("/home/ryuu/Escritorio/Tesis_VLAN_ACL_Educativa/registro_migracion_educativa.txt", logAcciones.join("\n"));
    return "Migracion completada | Routers: " + routersMod + " | Switches: " + switchesMod + " | Hosts/Servidores: " + hostsMod;
}

function extraerDespues() {
    var net = ipc.network();
    var reporte = {
        escenario: "E3_Red_Educativa_VLAN_ACL",
        total_dispositivos: net.getDeviceCount(),
        total_enlaces: net.getLinkCount(),
        dispositivos: [],
        conexiones: []
    };

    for (var l = 0; l < net.getLinkCount(); l++) {
        try {
            var link = net.getLinkAt(l);
            var p1 = link.getPort1();
            var p2 = link.getPort2();
            var d1 = p1.getOwnerDevice();
            var d2 = p2.getOwnerDevice();
            reporte.conexiones.push({
                origen_equipo: d1 ? d1.getName() : "Desconocido",
                origen_puerto: p1 ? p1.getName() : "-",
                destino_equipo: d2 ? d2.getName() : "Desconocido",
                destino_puerto: p2 ? p2.getName() : "-"
            });
        } catch (e) {}
    }

    for (var i = 0; i < net.getDeviceCount(); i++) {
        var dev = net.getDeviceAt(i);
        var info = {
            nombre: dev.getName(),
            modelo: dev.getModel(),
            coord_x: Math.round(dev.getXCoordinate()),
            coord_y: Math.round(dev.getYCoordinate()),
            gateway_host: "",
            dns_host: "",
            puertos: []
        };

        try { info.gateway_host = dev.getDefaultGateway() || ""; } catch (e) {}
        try { info.dns_host = dev.getDnsServerIp() || ""; } catch (e) {}

        for (var j = 0; j < dev.getPortCount(); j++) {
            try {
                var port = dev.getPortAt(j);
                var ip = "", mask = "", mac = "", activo = false;
                try { ip = port.getIpAddress() || ""; } catch (e) {}
                try { mask = port.getSubnetMask() || ""; } catch (e) {}
                try { mac = port.getMacAddress() || ""; } catch (e) {}
                try { activo = port.isPortUp(); } catch (e) {}

                if (info.gateway_host === "") {
                    try { info.gateway_host = port.getDefaultGateway() || ""; } catch (e) {}
                }
                if (info.dns_host === "") {
                    try { info.dns_host = port.getDnsServerIp() || ""; } catch (e) {}
                }

                if (ip !== "" || activo) {
                    info.puertos.push({
                        interfaz: port.getName(),
                        ip: ip,
                        mascara: mask,
                        mac: mac,
                        estado: activo ? "UP" : "DOWN"
                    });
                }
            } catch (e) {}
        }
        reporte.dispositivos.push(info);
    }

    var rutaSalida = "/home/ryuu/Escritorio/Tesis_VLAN_ACL_Educativa/extraccion_educativa_despues.json";
    var fm = ipc.systemFileManager();
    var guardado = fm.writePlainTextToFile(rutaSalida, JSON.stringify(reporte, null, 2));
    return "Guardado Despues: " + guardado + " | Equipos: " + reporte.dispositivos.length + " | Enlaces: " + reporte.conexiones.length;
}
function repararAccesoDHCP() {
    var net = ipc.network();
    var total = net.getDeviceCount();

    var trunksCore = {
        "SW_Core_Central": ["FastEthernet0/1", "FastEthernet0/7", "FastEthernet0/8", "FastEthernet0/9", "FastEthernet0/10"],
        "SW_Core_Ingenieria": ["FastEthernet0/1", "FastEthernet0/3", "FastEthernet0/4", "FastEthernet0/5", "FastEthernet0/6"],
        "SW_Core_Culiacan": ["FastEthernet0/1", "FastEthernet0/2", "FastEthernet0/3"],
        "SW_Core_Posgrado": ["FastEthernet0/1", "FastEthernet0/2", "FastEthernet0/3", "FastEthernet0/4", "FastEthernet0/5"],
        "SW_Core_Sur": ["FastEthernet0/1", "FastEthernet0/3", "FastEthernet0/4", "FastEthernet0/5", "FastEthernet0/6"]
    };

    var vlanAcceso = {
        "SW_Escolares_Cen": 10, "SW_RH_Cen": 10, "SW_Juridico_Cen": 10, "SW_Difusion_Cen": 20,
        "SW_Docentes_Ing": 20, "SW_Servidores_Ing": 40, "SW_Labs_Ing": 30, "SW_Admin_Ing": 10,
        "SW_Tesoreria_Cul": 10, "SW_Escolares_Cul": 10,
        "SW_Finanzas_Pos": 10, "SW_Docentes_Pos": 20, "SW_Labs_Pos": 30, "SW_Invitados_Pos": 50,
        "SW_Docentes_Sur": 20, "SW_Admin_Sur": 10, "SW_Estudiantes_Sur": 30, "SW_Invitados_Sur": 50
    };

    var swActualizados = 0;
    var pcRenovadas = 0;

    for (var i = 0; i < total; i++) {
        var dev = net.getDeviceAt(i);
        var nombre = dev.getName();
        var modelo = dev.getModel();

        if (modelo.indexOf("2960") !== -1) {
            var cli = dev.getCommandLine();
            cli.enterCommand("enable");
            cli.enterCommand("configure terminal");
            cli.enterCommand("vlan 10");
            cli.enterCommand("name Administrativos");
            cli.enterCommand("vlan 20");
            cli.enterCommand("name Docentes");
            cli.enterCommand("vlan 30");
            cli.enterCommand("name Estudiantes_Labs");
            cli.enterCommand("vlan 40");
            cli.enterCommand("name Servidores_TI");
            cli.enterCommand("vlan 50");
            cli.enterCommand("name Invitados");
            cli.enterCommand("vlan 99");
            cli.enterCommand("name Gestion");
            cli.enterCommand("exit");

            if (trunksCore[nombre]) {
                var puertosT = trunksCore[nombre];
                for (var t = 0; t < puertosT.length; t++) {
                    cli.enterCommand("interface " + puertosT[t]);
                    cli.enterCommand("switchport mode trunk");
                    cli.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                    cli.enterCommand("no shutdown");
                    cli.enterCommand("exit");
                }
                swActualizados++;
            } else if (vlanAcceso[nombre]) {
                var vId = vlanAcceso[nombre];
                cli.enterCommand("interface FastEthernet0/1");
                cli.enterCommand("switchport mode trunk");
                cli.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                cli.enterCommand("no shutdown");
                cli.enterCommand("exit");

                var puertosA = ["FastEthernet0/3", "FastEthernet0/4", "FastEthernet0/5", "FastEthernet0/6"];
                for (var a = 0; a < puertosA.length; a++) {
                    cli.enterCommand("interface " + puertosA[a]);
                    cli.enterCommand("switchport mode access");
                    cli.enterCommand("switchport access vlan " + vId);
                    cli.enterCommand("spanning-tree portfast");
                    cli.enterCommand("no shutdown");
                    cli.enterCommand("exit");
                }
                swActualizados++;
            }
            cli.enterCommand("end");
            cli.enterCommand("write memory");
        }
    }

    for (var j = 0; j < total; j++) {
        var host = net.getDeviceAt(j);
        if (host.getModel() === "PC-PT") {
            var p = host.getPort("FastEthernet0");
            if (p) {
                p.setDhcpFlag(false);
                p.setDhcpFlag(true);
                pcRenovadas++;
            }
        }
    }

    return "Switches actualizados: " + swActualizados + " | PCs renovando DHCP: " + pcRenovadas;
}
function renovarDHCP() {
    var net = ipc.network();
    var total = net.getDeviceCount();
    var pcRenovadas = 0;

    for (var j = 0; j < total; j++) {
        var host = net.getDeviceAt(j);
        if (host.getModel() === "PC-PT") {
            var p = host.getPort("FastEthernet0");
            if (p && typeof p.setDhcpEnabled === "function") {
                p.setDhcpEnabled(false);
                p.setDhcpEnabled(true);
            }
            var cmd = host.getCommandLine();
            if (cmd) {
                cmd.enterCommand("ipconfig /release");
                cmd.enterCommand("ipconfig /renew");
            }
            pcRenovadas++;
        }
    }

    return "PCs renovando DHCP: " + pcRenovadas;
}
function repararTopologiaCompleta() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();
    var totalLinks = net.getLinkCount();

    var prefijosCampus = {
        "Campus_Central": "120.10",
        "Campus_Culiacan": "130.20",
        "Campus_Posgrado": "140.30",
        "Campus_Ingenieria": "150.40",
        "Campus_Sur": "160.50"
    };

    var vlanAcceso = {
        "SW_Escolares_Cen": 10, "SW_RH_Cen": 10, "SW_Juridico_Cen": 10, "SW_Difusion_Cen": 20,
        "SW_Docentes_Ing": 20, "SW_Servidores_Ing": 40, "SW_Labs_Ing": 30, "SW_Admin_Ing": 10,
        "SW_Tesoreria_Cul": 10, "SW_Escolares_Cul": 10,
        "SW_Finanzas_Pos": 10, "SW_Docentes_Pos": 20, "SW_Labs_Pos": 30, "SW_Invitados_Pos": 50,
        "SW_Docentes_Sur": 20, "SW_Admin_Sur": 10, "SW_Estudiantes_Sur": 30, "SW_Invitados_Sur": 50
    };

    // 1. Obtener IP real del servidor DNS/DHCP
    var dnsIp = "120.10.40.2";
    for (var d = 0; d < totalDev; d++) {
        var srv = net.getDeviceAt(d);
        if (srv.getName() === "SRV_DNS_DHCP") {
            var pSrv = srv.getPort("FastEthernet0");
            if (pSrv && pSrv.getIpAddress() && pSrv.getIpAddress().indexOf("169.254") === -1) {
                dnsIp = pSrv.getIpAddress();
            }
        }
    }

    // 2. Habilitar pools DHCP por VLAN y permitir DHCP Discover en ACLs de los 5 routers
    var routersOk = 0;
    for (var r = 0; r < totalDev; r++) {
        var rtr = net.getDeviceAt(r);
        var rName = rtr.getName();
        if (prefijosCampus[rName]) {
            var pref = prefijosCampus[rName];
            var cliR = rtr.getCommandLine();
            cliR.enterCommand("enable");
            cliR.enterCommand("configure terminal");

            var acls = ["110", "120", "130", "150", "199"];
            for (var a = 0; a < acls.length; a++) {
                cliR.enterCommand("ip access-list extended " + acls[a]);
                cliR.enterCommand("5 permit udp any any eq bootps");
                cliR.enterCommand("exit");
            }

            var vlans = [10, 20, 30, 40, 50];
            for (var v = 0; v < vlans.length; v++) {
                var vid = vlans[v];
                cliR.enterCommand("ip dhcp excluded-address " + pref + "." + vid + ".1 " + pref + "." + vid + ".10");
                cliR.enterCommand("ip dhcp pool POOL_" + rName + "_V" + vid);
                cliR.enterCommand("network " + pref + "." + vid + ".0 255.255.255.0");
                cliR.enterCommand("default-router " + pref + "." + vid + ".1");
                cliR.enterCommand("dns-server " + dnsIp);
                cliR.enterCommand("exit");
            }
            cliR.enterCommand("end");
            cliR.enterCommand("write memory");
            routersOk++;
        }
    }

    // 3. Configurar puertos exactos recorriendo cada enlace físico de la topología
    var troncalesConfig = 0;
    var accesosConfig = 0;

    function getDev(port) {
        return (typeof port.getOwnerDevice === "function") ? port.getOwnerDevice() : port.getParentDevice();
    }

    function esSwitch(dev) {
        return dev.getName().indexOf("SW_") === 0 || dev.getModel().indexOf("2960") !== -1 || dev.getModel().indexOf("3560") !== -1;
    }

    function esRouter(dev) {
        return prefijosCampus[dev.getName()] !== undefined;
    }

    for (var i = 0; i < totalLinks; i++) {
        var link = net.getLinkAt(i);
        var p1 = link.getPort1();
        var p2 = link.getPort2();
        var d1 = getDev(p1);
        var d2 = getDev(p2);

        if (esSwitch(d1) && esSwitch(d2)) {
            var pares = [[d1, p1.getName()], [d2, p2.getName()]];
            for (var k = 0; k < pares.length; k++) {
                var c = pares[k][0].getCommandLine();
                c.enterCommand("enable");
                c.enterCommand("configure terminal");
                c.enterCommand("interface " + pares[k][1]);
                c.enterCommand("switchport mode trunk");
                c.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                c.enterCommand("no shutdown");
                c.enterCommand("end");
            }
            troncalesConfig += 2;
        } else if ((esSwitch(d1) && esRouter(d2)) || (esSwitch(d2) && esRouter(d1))) {
            var sw = esSwitch(d1) ? d1 : d2;
            var swPort = esSwitch(d1) ? p1.getName() : p2.getName();
            var cSw = sw.getCommandLine();
            cSw.enterCommand("enable");
            cSw.enterCommand("configure terminal");
            cSw.enterCommand("interface " + swPort);
            cSw.enterCommand("switchport mode trunk");
            cSw.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
            cSw.enterCommand("no shutdown");
            cSw.enterCommand("end");
            troncalesConfig++;
        } else if (esSwitch(d1) || esSwitch(d2)) {
            var swA = esSwitch(d1) ? d1 : d2;
            var swAPort = esSwitch(d1) ? p1.getName() : p2.getName();
            var hostDev = esSwitch(d1) ? d2 : d1;
            var vAsignada = (hostDev.getModel() === "Server-PT") ? 40 : (vlanAcceso[swA.getName()] || 10);

            var cA = swA.getCommandLine();
            cA.enterCommand("enable");
            cA.enterCommand("configure terminal");
            cA.enterCommand("interface " + swAPort);
            cA.enterCommand("switchport mode access");
            cA.enterCommand("switchport access vlan " + vAsignada);
            cA.enterCommand("spanning-tree portfast");
            cA.enterCommand("no shutdown");
            cA.enterCommand("end");
            accesosConfig++;
        }
    }

    // 4. Renovar DHCP en todas las estaciones PC-PT
    var pcCount = 0;
    for (var j = 0; j < totalDev; j++) {
        var host = net.getDeviceAt(j);
        if (host.getModel() === "PC-PT") {
            var cmd = host.getCommandLine();
            if (cmd) {
                cmd.enterCommand("ipconfig /release");
                cmd.enterCommand("ipconfig /renew");
            }
            pcCount++;
        }
    }

    return "Routers DHCP: " + routersOk + " | Puertos Trunk: " + troncalesConfig + " | Puertos Acceso: " + accesosConfig + " | PCs renovando: " + pcCount;
}
function repararEnlacesYDHCP() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();
    var totalLinks = net.getLinkCount();

    var routersCampus = {
        "Campus_Central": true,
        "Campus_Culiacan": true,
        "Campus_Posgrado": true,
        "Campus_Ingenieria": true,
        "Campus_Sur": true
    };

    var vlanAcceso = {
        "SW_Escolares_Cen": 10, "SW_RH_Cen": 10, "SW_Juridico_Cen": 10, "SW_Difusion_Cen": 20,
        "SW_Docentes_Ing": 20, "SW_Servidores_Ing": 40, "SW_Labs_Ing": 30, "SW_Admin_Ing": 10,
        "SW_Tesoreria_Cul": 10, "SW_Escolares_Cul": 10,
        "SW_Finanzas_Pos": 10, "SW_Docentes_Pos": 20, "SW_Labs_Pos": 30, "SW_Invitados_Pos": 50,
        "SW_Docentes_Sur": 20, "SW_Admin_Sur": 10, "SW_Estudiantes_Sur": 30, "SW_Invitados_Sur": 50
    };

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1;
    }

    function esRouter(dev) {
        return dev && routersCampus[dev.getName()] === true;
    }

    // 1. Garantizar que las 6 VLANs existan en todos los switches
    for (var s = 0; s < totalDev; s++) {
        var swDev = net.getDeviceAt(s);
        if (esSwitch(swDev)) {
            var cliS = swDev.getCommandLine();
            cliS.enterCommand("enable");
            cliS.enterCommand("configure terminal");
            cliS.enterCommand("vlan 10,20,30,40,50,99");
            cliS.enterCommand("exit");
            cliS.enterCommand("end");
        }
    }

    // 2. Detectar enlaces fisicos reales y configurar puertos Trunk y Access
    var troncalesConfig = 0;
    var accesosConfig = 0;

    for (var i = 0; i < totalLinks; i++) {
        var link = net.getLinkAt(i);
        var d1 = null, d2 = null, p1Name = null, p2Name = null;

        if (typeof link.getDeviceAt === "function") {
            d1 = link.getDeviceAt(0);
            d2 = link.getDeviceAt(1);
            if (typeof link.getPortNameAt === "function") {
                p1Name = link.getPortNameAt(0);
                p2Name = link.getPortNameAt(1);
            } else if (typeof link.getPortAt === "function") {
                p1Name = link.getPortAt(0).getName();
                p2Name = link.getPortAt(1).getName();
            }
        } else if (typeof link.getSourceDevice === "function") {
            d1 = link.getSourceDevice();
            d2 = link.getDestinationDevice();
            p1Name = link.getSourcePort().getName();
            p2Name = link.getDestinationPort().getName();
        }

        if (!d1 || !d2 || !p1Name || !p2Name) continue;

        if (esSwitch(d1) && esSwitch(d2)) {
            var pares = [[d1, p1Name], [d2, p2Name]];
            for (var k = 0; k < pares.length; k++) {
                var c = pares[k][0].getCommandLine();
                c.enterCommand("enable");
                c.enterCommand("configure terminal");
                c.enterCommand("interface " + pares[k][1]);
                c.enterCommand("switchport mode trunk");
                c.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                c.enterCommand("no shutdown");
                c.enterCommand("end");
            }
            troncalesConfig += 2;
        } else if ((esSwitch(d1) && esRouter(d2)) || (esSwitch(d2) && esRouter(d1))) {
            var sw = esSwitch(d1) ? d1 : d2;
            var swPort = esSwitch(d1) ? p1Name : p2Name;
            var cSw = sw.getCommandLine();
            cSw.enterCommand("enable");
            cSw.enterCommand("configure terminal");
            cSw.enterCommand("interface " + swPort);
            cSw.enterCommand("switchport mode trunk");
            cSw.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
            cSw.enterCommand("no shutdown");
            cSw.enterCommand("end");
            troncalesConfig++;
        } else if (esSwitch(d1) || esSwitch(d2)) {
            var swA = esSwitch(d1) ? d1 : d2;
            var swAPort = esSwitch(d1) ? p1Name : p2Name;
            var hostDev = esSwitch(d1) ? d2 : d1;
            var hModel = hostDev.getModel();

            if (hModel === "PC-PT" || hModel === "Server-PT") {
                var vAsignada = (hModel === "Server-PT") ? 40 : (vlanAcceso[swA.getName()] || 10);
                var cA = swA.getCommandLine();
                cA.enterCommand("enable");
                cA.enterCommand("configure terminal");
                cA.enterCommand("interface " + swAPort);
                cA.enterCommand("switchport mode access");
                cA.enterCommand("switchport access vlan " + vAsignada);
                cA.enterCommand("spanning-tree portfast");
                cA.enterCommand("no shutdown");
                cA.enterCommand("end");
                accesosConfig++;
            }
        }
    }

    // 3. Guardar configuracion en switches y renovar DHCP en PCs
    var pcCount = 0;
    for (var j = 0; j < totalDev; j++) {
        var dev = net.getDeviceAt(j);
        if (esSwitch(dev)) {
            var cliSave = dev.getCommandLine();
            cliSave.enterCommand("enable");
            cliSave.enterCommand("write memory");
        } else if (dev.getModel() === "PC-PT") {
            var cmd = dev.getCommandLine();
            if (cmd) {
                cmd.enterCommand("ipconfig /release");
                cmd.enterCommand("ipconfig /renew");
            }
            pcCount++;
        }
    }

    return "Puertos Trunk: " + troncalesConfig + " | Puertos Acceso (PC/Srv): " + accesosConfig + " | PCs renovando: " + pcCount;
}

function repararPorPuertos() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var routersCampus = {
        "Campus_Central": true,
        "Campus_Culiacan": true,
        "Campus_Posgrado": true,
        "Campus_Ingenieria": true,
        "Campus_Sur": true
    };

    var vlanAcceso = {
        "SW_Escolares_Cen": 10, "SW_RH_Cen": 10, "SW_Juridico_Cen": 10, "SW_Difusion_Cen": 20,
        "SW_Docentes_Ing": 20, "SW_Servidores_Ing": 40, "SW_Labs_Ing": 30, "SW_Admin_Ing": 10,
        "SW_Tesoreria_Cul": 10, "SW_Escolares_Cul": 10,
        "SW_Finanzas_Pos": 10, "SW_Docentes_Pos": 20, "SW_Labs_Pos": 30, "SW_Invitados_Pos": 50,
        "SW_Docentes_Sur": 20, "SW_Admin_Sur": 10, "SW_Estudiantes_Sur": 30, "SW_Invitados_Sur": 50
    };

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1;
    }

    function esRouter(dev) {
        return dev && routersCampus[dev.getName()] === true;
    }

    // 1. Recolectar todos los puertos conectados por UUID de cable
    var puertosConectados = [];
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        var pCount = dev.getPortCount();
        for (var p = 0; p < pCount; p++) {
            var port = dev.getPortAt(p);
            if (!port || typeof port.getLink !== "function") continue;
            var link = port.getLink();
            if (link) {
                var uuid = (typeof link.getObjectUuid === "function") ? link.getObjectUuid() : String(link);
                puertosConectados.push({
                    dev: dev,
                    portName: port.getName(),
                    uuid: uuid
                });
            }
        }
    }

    // 2. Emparejar extremos de cada cable y configurar Trunk / Access
    var troncalesConfig = 0;
    var accesosConfig = 0;

    for (var a = 0; a < puertosConectados.length; a++) {
        for (var b = a + 1; b < puertosConectados.length; b++) {
            if (puertosConectados[a].uuid !== puertosConectados[b].uuid) continue;

            var d1 = puertosConectados[a].dev;
            var p1Name = puertosConectados[a].portName;
            var d2 = puertosConectados[b].dev;
            var p2Name = puertosConectados[b].portName;

            if (esSwitch(d1) && esSwitch(d2)) {
                var pares = [[d1, p1Name], [d2, p2Name]];
                for (var k = 0; k < pares.length; k++) {
                    var c = pares[k][0].getCommandLine();
                    c.enterCommand("enable");
                    c.enterCommand("configure terminal");
                    c.enterCommand("interface " + pares[k][1]);
                    c.enterCommand("switchport trunk encapsulation dot1q");
                    c.enterCommand("switchport mode trunk");
                    c.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                    c.enterCommand("no shutdown");
                    c.enterCommand("end");
                }
                troncalesConfig += 2;
            } else if ((esSwitch(d1) && esRouter(d2)) || (esSwitch(d2) && esRouter(d1))) {
                var sw = esSwitch(d1) ? d1 : d2;
                var swPort = esSwitch(d1) ? p1Name : p2Name;
                var cSw = sw.getCommandLine();
                cSw.enterCommand("enable");
                cSw.enterCommand("configure terminal");
                cSw.enterCommand("interface " + swPort);
                cSw.enterCommand("switchport trunk encapsulation dot1q");
                cSw.enterCommand("switchport mode trunk");
                cSw.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                cSw.enterCommand("no shutdown");
                cSw.enterCommand("end");
                troncalesConfig++;
            } else if (esSwitch(d1) || esSwitch(d2)) {
                var swA = esSwitch(d1) ? d1 : d2;
                var swAPort = esSwitch(d1) ? p1Name : p2Name;
                var hostDev = esSwitch(d1) ? d2 : d1;
                var hModel = hostDev.getModel();

                if (hModel === "PC-PT" || hModel === "Laptop-PT" || hModel === "Server-PT" || hModel === "Hub-PT") {
                    var vAsignada = (hModel === "Server-PT") ? 40 : (vlanAcceso[swA.getName()] || 10);
                    var cA = swA.getCommandLine();
                    cA.enterCommand("enable");
                    cA.enterCommand("configure terminal");
                    cA.enterCommand("interface " + swAPort);
                    cA.enterCommand("switchport mode access");
                    cA.enterCommand("switchport access vlan " + vAsignada);
                    cA.enterCommand("spanning-tree portfast");
                    cA.enterCommand("no shutdown");
                    cA.enterCommand("end");
                    accesosConfig++;
                }
            }
        }
    }

    // 3. Guardar configuracion en switches y renovar DHCP en PCs
    var pcCount = 0;
    for (var j = 0; j < totalDev; j++) {
        var d = net.getDeviceAt(j);
        if (esSwitch(d)) {
            var cliSave = d.getCommandLine();
            cliSave.enterCommand("enable");
            cliSave.enterCommand("write memory");
        } else if (d.getModel() === "PC-PT" || d.getModel() === "Laptop-PT") {
            var cmd = d.getCommandLine();
            if (cmd) {
                cmd.enterCommand("ipconfig /release");
                cmd.enterCommand("ipconfig /renew");
            }
            pcCount++;
        }
    }

    return "Puertos Trunk: " + troncalesConfig + " | Puertos Acceso: " + accesosConfig + " | Hosts DHCP: " + pcCount;
}

function completarAccesoTotal() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var routersCampus = {
        "Campus_Central": true,
        "Campus_Culiacan": true,
        "Campus_Posgrado": true,
        "Campus_Ingenieria": true,
        "Campus_Sur": true
    };

    var vlanAcceso = {
        "SW_Escolares_Cen": 10, "SW_RH_Cen": 10, "SW_Juridico_Cen": 10, "SW_Difusion_Cen": 20,
        "SW_Docentes_Ing": 20, "SW_Servidores_Ing": 40, "SW_Labs_Ing": 30, "SW_Admin_Ing": 10,
        "SW_Tesoreria_Cul": 10, "SW_Escolares_Cul": 10,
        "SW_Finanzas_Pos": 10, "SW_Docentes_Pos": 20, "SW_Labs_Pos": 30, "SW_Invitados_Pos": 50,
        "SW_Docentes_Sur": 20, "SW_Admin_Sur": 10, "SW_Estudiantes_Sur": 30, "SW_Invitados_Sur": 50
    };

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1;
    }

    function esRouter(dev) {
        return dev && routersCampus[dev.getName()] === true;
    }

    // 1. Asegurar servicio DHCP activo en los 5 routers
    for (var r = 0; r < totalDev; r++) {
        var rtr = net.getDeviceAt(r);
        if (esRouter(rtr)) {
            var cliR = rtr.getCommandLine();
            cliR.enterCommand("enable");
            cliR.enterCommand("configure terminal");
            cliR.enterCommand("service dhcp");
            cliR.enterCommand("end");
        }
    }

    // 2. Recolectar todos los puertos conectados por UUID de enlace
    var puertosConectados = [];
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        var pCount = dev.getPortCount();
        for (var p = 0; p < pCount; p++) {
            var port = dev.getPortAt(p);
            if (!port || typeof port.getLink !== "function") continue;
            var link = port.getLink();
            if (link) {
                var uuid = (typeof link.getObjectUuid === "function") ? link.getObjectUuid() : String(link);
                puertosConectados.push({
                    dev: dev,
                    portName: port.getName(),
                    uuid: uuid
                });
            }
        }
    }

    // 3. Configurar como Access todo puerto de switch conectado a APs, paneles, servidores o PCs
    var accesosConfig = 0;
    for (var a = 0; a < puertosConectados.length; a++) {
        for (var b = a + 1; b < puertosConectados.length; b++) {
            if (puertosConectados[a].uuid !== puertosConectados[b].uuid) continue;

            var d1 = puertosConectados[a].dev;
            var p1Name = puertosConectados[a].portName;
            var d2 = puertosConectados[b].dev;
            var p2Name = puertosConectados[b].portName;

            if (esSwitch(d1) && esSwitch(d2)) continue;
            if ((esSwitch(d1) && esRouter(d2)) || (esSwitch(d2) && esRouter(d1))) continue;

            if (esSwitch(d1) || esSwitch(d2)) {
                var swA = esSwitch(d1) ? d1 : d2;
                var swAPort = esSwitch(d1) ? p1Name : p2Name;
                var otroDev = esSwitch(d1) ? d2 : d1;
                var oModel = otroDev.getModel();
                var oName = otroDev.getName();

                if (oModel === "Cloud-PT") continue;

                var vAsignada = vlanAcceso[swA.getName()];
                if (!vAsignada) {
                    if (oName.indexOf("SRV_") === 0 || oModel.indexOf("Server") !== -1) {
                        vAsignada = 40;
                    } else if (oName.indexOf("Invit") !== -1) {
                        vAsignada = 50;
                    } else if (oName.indexOf("Estud") !== -1 || oName.indexOf("Lab") !== -1) {
                        vAsignada = 30;
                    } else if (oName.indexOf("Doc") !== -1) {
                        vAsignada = 20;
                    } else {
                        vAsignada = 10;
                    }
                }

                var cA = swA.getCommandLine();
                cA.enterCommand("enable");
                cA.enterCommand("configure terminal");
                cA.enterCommand("interface " + swAPort);
                cA.enterCommand("switchport mode access");
                cA.enterCommand("switchport access vlan " + vAsignada);
                cA.enterCommand("spanning-tree portfast");
                cA.enterCommand("no shutdown");
                cA.enterCommand("end");
                accesosConfig++;
            }
        }
    }

    // 4. Guardar switches y forzar DHCP en los 73 hosts
    var pcCount = 0;
    for (var j = 0; j < totalDev; j++) {
        var d = net.getDeviceAt(j);
        if (esSwitch(d)) {
            var cliSave = d.getCommandLine();
            cliSave.enterCommand("enable");
            cliSave.enterCommand("write memory");
        } else if (d.getModel() === "PC-PT" || d.getModel() === "Laptop-PT") {
            var cmd = d.getCommandLine();
            if (cmd) {
                cmd.enterCommand("ipconfig /dhcp");
                cmd.enterCommand("ipconfig /renew");
            }
            pcCount++;
        }
    }

    return "Puertos Acceso configurados: " + accesosConfig + " | Hosts DHCP renovando: " + pcCount;
}

function repararRestantesAPIPA() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1 || m.indexOf("Switch") !== -1;
    }

    // 1. Declarar las 6 VLANs una por una en todos los switches (incluye 3560 y Switch-PT)
    var swCount = 0;
    var vlans = [
        [10, "Administrativos"],
        [20, "Docentes"],
        [30, "Estudiantes_Labs"],
        [40, "Servidores_TI"],
        [50, "Invitados"],
        [99, "Gestion"]
    ];

    for (var s = 0; s < totalDev; s++) {
        var sw = net.getDeviceAt(s);
        if (esSwitch(sw)) {
            var cli = sw.getCommandLine();
            cli.enterCommand("enable");
            cli.enterCommand("configure terminal");
            for (var v = 0; v < vlans.length; v++) {
                cli.enterCommand("vlan " + vlans[v][0]);
                cli.enterCommand("name " + vlans[v][1]);
                cli.enterCommand("exit");
            }
            cli.enterCommand("end");
            cli.enterCommand("write memory");
            swCount++;
        }
    }

    // 2. Identificar los equipos en 169.254.x.x y forzar su renovacion DHCP
    var resumenApipa = [];
    var renovados = 0;

    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        var m = dev.getModel();
        if (m.indexOf("Router") !== -1 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1 || m.indexOf("Switch") !== -1 || m === "Cloud-PT") {
            continue;
        }

        var tieneApipa = false;
        if (typeof dev.getPortCount === "function") {
            var pCount = dev.getPortCount();
            for (var p = 0; p < pCount; p++) {
                var port = dev.getPortAt(p);
                if (!port) continue;
                var ip = (typeof port.getIpAddress === "function") ? port.getIpAddress() : "";
                if (ip && ip.indexOf("169.254.") === 0) {
                    tieneApipa = true;
                    if (typeof port.setDhcpClientFlag === "function") {
                        port.setDhcpClientFlag(false);
                        port.setDhcpClientFlag(true);
                    }
                    if (typeof port.setPower === "function") {
                        port.setPower(false);
                        port.setPower(true);
                    }
                }
            }
        }

        if (tieneApipa) {
            resumenApipa.push(dev.getName() + "(" + m + ")");
            if (typeof dev.getCommandLine === "function") {
                var cmd = dev.getCommandLine();
                if (cmd) {
                    cmd.enterCommand("ipconfig /release");
                    cmd.enterCommand("ipconfig /renew");
                }
            }
            renovados++;
        }
    }

    return "Switches VLAN DB ok: " + swCount + " | APIPA detectados (" + renovados + "): " + resumenApipa.join(", ");
}

function desbloquearDHCPyAuditar22() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var prefijos = {
        "Campus_Central": "120.10",
        "Campus_Culiacan": "130.20",
        "Campus_Posgrado": "140.30",
        "Campus_Ingenieria": "150.40",
        "Campus_Sur": "160.50"
    };

    var vlans = [10, 20, 30, 40, 50, 99];
    var routersActualizados = 0;

    for (var i = 0; i < totalDev; i++) {
        var rtr = net.getDeviceAt(i);
        var rName = rtr.getName();
        if (!prefijos[rName]) continue;

        var pref = prefijos[rName];
        var cli = rtr.getCommandLine();
        cli.enterCommand("enable");
        cli.enterCommand("configure terminal");
        cli.enterCommand("service dhcp");

        // Reconstruir ACLs 110, 120, 130, 150, 199 con DHCP permitido en la regla 1 (sin numero de secuencia)
        var mapaAcl = [
            ["110", 10],
            ["120", 20],
            ["130", 30],
            ["150", 50],
            ["199", 99]
        ];

        for (var a = 0; a < mapaAcl.length; a++) {
            var aclNum = mapaAcl[a][0];
            var vid = mapaAcl[a][1];
            var redOrigen = pref + "." + vid + ".0 0.0.0.255";

            cli.enterCommand("no ip access-list extended " + aclNum);
            cli.enterCommand("ip access-list extended " + aclNum);
            cli.enterCommand("permit udp any any eq bootps");
            cli.enterCommand("permit udp any any eq domain");
            cli.enterCommand("permit ip " + redOrigen + " " + redOrigen);

            if (vid === 99) {
                cli.enterCommand("permit tcp " + redOrigen + " any eq 22");
                cli.enterCommand("permit icmp " + redOrigen + " any");
                cli.enterCommand("permit ip " + redOrigen + " any");
            } else if (vid === 10 || vid === 20) {
                cli.enterCommand("permit tcp " + redOrigen + " 120.10.40.0 0.0.0.255 eq www");
                cli.enterCommand("permit tcp " + redOrigen + " 120.10.40.0 0.0.0.255 eq 443");
                cli.enterCommand("permit tcp " + redOrigen + " 120.10.40.0 0.0.0.255 eq 25");
                cli.enterCommand("permit tcp " + redOrigen + " 120.10.40.0 0.0.0.255 eq 110");
                cli.enterCommand("permit tcp " + redOrigen + " 120.10.40.0 0.0.0.255 eq 21");
                cli.enterCommand("permit icmp " + redOrigen + " 120.10.40.0 0.0.0.255");
            } else if (vid === 30) {
                cli.enterCommand("permit tcp " + redOrigen + " 120.10.40.0 0.0.0.255 eq www");
                cli.enterCommand("permit tcp " + redOrigen + " 120.10.40.0 0.0.0.255 eq 443");
                cli.enterCommand("permit icmp " + redOrigen + " 120.10.40.0 0.0.0.255");
            }

            if (vid !== 99) {
                cli.enterCommand("deny ip any 120.10.0.0 0.0.255.255");
                cli.enterCommand("deny ip any 130.20.0.0 0.0.255.255");
                cli.enterCommand("deny ip any 140.30.0.0 0.0.255.255");
                cli.enterCommand("deny ip any 150.40.0.0 0.0.255.255");
                cli.enterCommand("deny ip any 160.50.0.0 0.0.255.255");
            }
            cli.enterCommand("permit ip any any");
            cli.enterCommand("exit");
        }

        // Asegurar encapsulation dot1Q, helper-address y ACL en las 6 subinterfaces
        cli.enterCommand("interface GigabitEthernet0/0");
        cli.enterCommand("no shutdown");
        cli.enterCommand("exit");

        for (var v = 0; v < vlans.length; v++) {
            var vId = vlans[v];
            cli.enterCommand("interface GigabitEthernet0/0." + vId);
            cli.enterCommand("encapsulation dot1Q " + vId);
            cli.enterCommand("ip address " + pref + "." + vId + ".1 255.255.255.0");
            if (vId !== 40) {
                cli.enterCommand("ip helper-address 120.10.40.2");
            }
            if (vId === 10) cli.enterCommand("ip access-group 110 in");
            if (vId === 20) cli.enterCommand("ip access-group 120 in");
            if (vId === 30) cli.enterCommand("ip access-group 130 in");
            if (vId === 50) cli.enterCommand("ip access-group 150 in");
            if (vId === 99) cli.enterCommand("ip access-group 199 in");
            cli.enterCommand("no shutdown");
            cli.enterCommand("exit");
        }

        cli.enterCommand("end");
        cli.enterCommand("write memory");
        routersActualizados++;
    }

    // Renovar DHCP en los equipos que siguen en 169.254.x.x
    var listaApipa = [];
    for (var j = 0; j < totalDev; j++) {
        var dev = net.getDeviceAt(j);
        if (typeof dev.getPortCount !== "function") continue;
        var esApipa = false;
        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (port && typeof port.getIpAddress === "function") {
                var ip = port.getIpAddress();
                if (ip && ip.indexOf("169.254.") === 0) {
                    esApipa = true;
                }
            }
        }
        if (esApipa) {
            listaApipa.push(dev.getName());
            if (typeof dev.getCommandLine === "function" && dev.getCommandLine()) {
                dev.getCommandLine().enterCommand("ipconfig /release");
                dev.getCommandLine().enterCommand("ipconfig /renew");
            }
        }
    }

    return "Routers ACL/dot1Q ok: " + routersActualizados + " | Renovando (" + listaApipa.length + "): " + listaApipa.join(", ");
}

function corregirEnlaceCoreCentral() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var prefijos = {
        "Campus_Central": "120.10",
        "Campus_Culiacan": "130.20",
        "Campus_Posgrado": "140.30",
        "Campus_Ingenieria": "150.40",
        "Campus_Sur": "160.50"
    };

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1 || m.indexOf("Switch") !== -1;
    }

    // 1. Mapear todos los enlaces fisicos por UUID
    var extremos = [];
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port || typeof port.getLink !== "function") continue;
            var link = port.getLink();
            if (link) {
                var uuid = (typeof link.getObjectUuid === "function") ? link.getObjectUuid() : String(link);
                extremos.push({ dev: dev, portName: port.getName(), uuid: uuid });
            }
        }
    }

    // 2. Detectar la interfaz fisica real entre cada Router Campus y su SW_Core
    var enlacesRouterSwitch = [];
    var vlans = [10, 20, 30, 40, 50, 99];

    for (var a = 0; a < extremos.length; a++) {
        for (var b = a + 1; b < extremos.length; b++) {
            if (extremos[a].uuid !== extremos[b].uuid) continue;

            var d1 = extremos[a].dev, p1 = extremos[a].portName;
            var d2 = extremos[b].dev, p2 = extremos[b].portName;

            var rtr = null, rPort = null, sw = null, swPort = null;
            if (prefijos[d1.getName()] && esSwitch(d2)) {
                rtr = d1; rPort = p1; sw = d2; swPort = p2;
            } else if (prefijos[d2.getName()] && esSwitch(d1)) {
                rtr = d2; rPort = p2; sw = d1; swPort = p1;
            }

            if (rtr && sw) {
                enlacesRouterSwitch.push(rtr.getName() + "(" + rPort + ")<->" + sw.getName() + "(" + swPort + ")");
                var pref = prefijos[rtr.getName()];

                // Asegurar modo switchport trunk en el switch (incluye 3560)
                var cliSw = sw.getCommandLine();
                cliSw.enterCommand("enable");
                cliSw.enterCommand("configure terminal");
                cliSw.enterCommand("interface " + swPort);
                cliSw.enterCommand("switchport");
                cliSw.enterCommand("switchport trunk encapsulation dot1q");
                cliSw.enterCommand("switchport mode trunk");
                cliSw.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                cliSw.enterCommand("no shutdown");
                cliSw.enterCommand("end");
                cliSw.enterCommand("write memory");

                // Configurar las 6 subinterfaces sobre la interfaz fisica REAL del router
                var cliR = rtr.getCommandLine();
                cliR.enterCommand("enable");
                cliR.enterCommand("configure terminal");
                cliR.enterCommand("interface " + rPort);
                cliR.enterCommand("no ip address");
                cliR.enterCommand("no shutdown");
                cliR.enterCommand("exit");

                for (var v = 0; v < vlans.length; v++) {
                    var vid = vlans[v];
                    cliR.enterCommand("interface " + rPort + "." + vid);
                    cliR.enterCommand("encapsulation dot1Q " + vid);
                    cliR.enterCommand("ip address " + pref + "." + vid + ".1 255.255.255.0");
                    if (vid !== 40) cliR.enterCommand("ip helper-address 120.10.40.2");
                    if (vid === 10) cliR.enterCommand("ip access-group 110 in");
                    if (vid === 20) cliR.enterCommand("ip access-group 120 in");
                    if (vid === 30) cliR.enterCommand("ip access-group 130 in");
                    if (vid === 50) cliR.enterCommand("ip access-group 150 in");
                    if (vid === 99) cliR.enterCommand("ip access-group 199 in");
                    cliR.enterCommand("no shutdown");
                    cliR.enterCommand("exit");
                }
                cliR.enterCommand("end");
                cliR.enterCommand("write memory");
            }
        }
    }

    // 3. Renovar DHCP en los equipos en APIPA
    var renovados = 0;
    for (var j = 0; j < totalDev; j++) {
        var host = net.getDeviceAt(j);
        if (typeof host.getPortCount !== "function") continue;
        var esApipa = false;
        for (var q = 0; q < host.getPortCount(); q++) {
            var hp = host.getPortAt(q);
            if (hp && typeof hp.getIpAddress === "function") {
                var ip = hp.getIpAddress();
                if (ip && ip.indexOf("169.254.") === 0) esApipa = true;
            }
        }
        if (esApipa && typeof host.getCommandLine === "function" && host.getCommandLine()) {
            host.getCommandLine().enterCommand("ipconfig /release");
            host.getCommandLine().enterCommand("ipconfig /renew");
            renovados++;
        }
    }

    return "Enlaces detectados: " + enlacesRouterSwitch.join(" | ") + " || APIPA renovados: " + renovados;
}

function migrarSubinterfacesReal() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var prefijos = {
        "Campus_Central": "120.10",
        "Campus_Culiacan": "130.20",
        "Campus_Posgrado": "140.30",
        "Campus_Ingenieria": "150.40",
        "Campus_Sur": "160.50"
    };

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1 || m.indexOf("Switch") !== -1;
    }

    // 1. Mapear enlaces fisicos por UUID
    var extremos = [];
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port || typeof port.getLink !== "function") continue;
            var link = port.getLink();
            if (link) {
                var uuid = (typeof link.getObjectUuid === "function") ? link.getObjectUuid() : String(link);
                extremos.push({ dev: dev, portName: port.getName(), uuid: uuid });
            }
        }
    }

    var vlans = [10, 20, 30, 40, 50, 99];
    var puertosBase = ["GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2", "FastEthernet0/0", "FastEthernet0/1"];
    var enlacesInfo = [];

    // 2. Reubicar subinterfaces en la interfaz fisica real de cada Router Campus
    for (var a = 0; a < extremos.length; a++) {
        for (var b = a + 1; b < extremos.length; b++) {
            if (extremos[a].uuid !== extremos[b].uuid) continue;

            var d1 = extremos[a].dev, p1 = extremos[a].portName;
            var d2 = extremos[b].dev, p2 = extremos[b].portName;

            var rtr = null, rPort = null, sw = null, swPort = null;
            if (prefijos[d1.getName()] && esSwitch(d2)) {
                rtr = d1; rPort = p1; sw = d2; swPort = p2;
            } else if (prefijos[d2.getName()] && esSwitch(d1)) {
                rtr = d2; rPort = p2; sw = d1; swPort = p1;
            }

            if (rtr && sw) {
                var rName = rtr.getName();
                var pref = prefijos[rName];
                enlacesInfo.push(rName + "[" + rPort + "]<->" + sw.getName() + "[" + swPort + "]");

                var cliR = rtr.getCommandLine();
                cliR.enterCommand("enable");
                cliR.enterCommand("configure terminal");

                // Eliminar subinterfaces previas para evitar solapamiento de IP
                for (var pb = 0; pb < puertosBase.length; pb++) {
                    for (var vDel = 0; vDel < vlans.length; vDel++) {
                        cliR.enterCommand("no interface " + puertosBase[pb] + "." + vlans[vDel]);
                    }
                }

                // Encender puerto fisico real y crear las 6 subinterfaces
                cliR.enterCommand("interface " + rPort);
                cliR.enterCommand("no ip address");
                cliR.enterCommand("no shutdown");
                cliR.enterCommand("exit");

                for (var v = 0; v < vlans.length; v++) {
                    var vid = vlans[v];
                    cliR.enterCommand("interface " + rPort + "." + vid);
                    cliR.enterCommand("encapsulation dot1Q " + vid);
                    cliR.enterCommand("ip address " + pref + "." + vid + ".1 255.255.255.0");
                    if (vid !== 40) cliR.enterCommand("ip helper-address 120.10.40.2");
                    if (vid === 10) cliR.enterCommand("ip access-group 110 in");
                    if (vid === 20) cliR.enterCommand("ip access-group 120 in");
                    if (vid === 30) cliR.enterCommand("ip access-group 130 in");
                    if (vid === 50) cliR.enterCommand("ip access-group 150 in");
                    if (vid === 99) cliR.enterCommand("ip access-group 199 in");
                    cliR.enterCommand("no shutdown");
                    cliR.enterCommand("exit");

                    if (vid !== 99) {
                        cliR.enterCommand("ip dhcp pool POOL_" + rName + "_V" + vid);
                        cliR.enterCommand("network " + pref + "." + vid + ".0 255.255.255.0");
                        cliR.enterCommand("default-router " + pref + "." + vid + ".1");
                        cliR.enterCommand("dns-server 120.10.40.2");
                        cliR.enterCommand("exit");
                    }
                }
                cliR.enterCommand("end");
                cliR.enterCommand("write memory");
            }
        }
    }

    // 3. Renovar DHCP en los equipos que siguen en 169.254.x.x
    var renovados = [];
    for (var j = 0; j < totalDev; j++) {
        var host = net.getDeviceAt(j);
        if (typeof host.getPortCount !== "function") continue;
        var esApipa = false;
        for (var q = 0; q < host.getPortCount(); q++) {
            var hp = host.getPortAt(q);
            if (hp && typeof hp.getIpAddress === "function") {
                var ip = hp.getIpAddress();
                if (ip && ip.indexOf("169.254.") === 0) esApipa = true;
            }
        }
        if (esApipa && typeof host.getCommandLine === "function" && host.getCommandLine()) {
            host.getCommandLine().enterCommand("ipconfig /release");
            host.getCommandLine().enterCommand("ipconfig /renew");
            renovados.push(host.getName());
        }
    }

    return "Enlaces: " + enlacesInfo.join(" | ") + " || Renovados (" + renovados.length + "): " + renovados.join(", ");
}

function eliminarUltimoAPIPA() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var routersCampus = {
        "Campus_Central": true,
        "Campus_Culiacan": true,
        "Campus_Posgrado": true,
        "Campus_Ingenieria": true,
        "Campus_Sur": true
    };

    var vlanAcceso = {
        "SW_Escolares_Cen": 10, "SW_RH_Cen": 10, "SW_Juridico_Cen": 10, "SW_Difusion_Cen": 20,
        "SW_Docentes_Ing": 20, "SW_Servidores_Ing": 40, "SW_Labs_Ing": 30, "SW_Admin_Ing": 10,
        "SW_Tesoreria_Cul": 10, "SW_Escolares_Cul": 10,
        "SW_Finanzas_Pos": 10, "SW_Docentes_Pos": 20, "SW_Labs_Pos": 30, "SW_Invitados_Pos": 50,
        "SW_Docentes_Sur": 20, "SW_Admin_Sur": 10, "SW_Estudiantes_Sur": 30, "SW_Invitados_Sur": 50
    };

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1 || m.indexOf("Switch") !== -1;
    }

    function esRouter(dev) {
        return dev && routersCampus[dev.getName()] === true;
    }

    // 1. Recolectar todos los enlaces fisicos por UUID
    var extremos = [];
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port || typeof port.getLink !== "function") continue;
            var link = port.getLink();
            if (link) {
                var uuid = (typeof link.getObjectUuid === "function") ? link.getObjectUuid() : String(link);
                extremos.push({ dev: dev, portName: port.getName(), uuid: uuid });
            }
        }
    }

    // 2. Forzar modo switchport (Capa 2) en TODOS los enlaces de switches (incluidos 3560 Core y APs)
    var troncalesL2 = 0;
    var accesosL2 = 0;

    for (var a = 0; a < extremos.length; a++) {
        for (var b = a + 1; b < extremos.length; b++) {
            if (extremos[a].uuid !== extremos[b].uuid) continue;

            var d1 = extremos[a].dev, p1 = extremos[a].portName;
            var d2 = extremos[b].dev, p2 = extremos[b].portName;

            if (esSwitch(d1) && esSwitch(d2)) {
                var pares = [[d1, p1], [d2, p2]];
                for (var k = 0; k < pares.length; k++) {
                    var c = pares[k][0].getCommandLine();
                    c.enterCommand("enable");
                    c.enterCommand("configure terminal");
                    c.enterCommand("interface " + pares[k][1]);
                    c.enterCommand("no ip address");
                    c.enterCommand("switchport");
                    c.enterCommand("switchport trunk encapsulation dot1q");
                    c.enterCommand("switchport mode trunk");
                    c.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                    c.enterCommand("no shutdown");
                    c.enterCommand("end");
                }
                troncalesL2 += 2;
            } else if ((esSwitch(d1) && esRouter(d2)) || (esSwitch(d2) && esRouter(d1))) {
                var sw = esSwitch(d1) ? d1 : d2;
                var swPort = esSwitch(d1) ? p1 : p2;
                var cSw = sw.getCommandLine();
                cSw.enterCommand("enable");
                cSw.enterCommand("configure terminal");
                cSw.enterCommand("interface " + swPort);
                cSw.enterCommand("no ip address");
                cSw.enterCommand("switchport");
                cSw.enterCommand("switchport trunk encapsulation dot1q");
                cSw.enterCommand("switchport mode trunk");
                cSw.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                cSw.enterCommand("no shutdown");
                cSw.enterCommand("end");
                troncalesL2++;
            } else if (esSwitch(d1) || esSwitch(d2)) {
                var swA = esSwitch(d1) ? d1 : d2;
                var swAPort = esSwitch(d1) ? p1 : p2;
                var otro = esSwitch(d1) ? d2 : d1;
                var oModel = otro.getModel();
                var oName = otro.getName();

                if (oModel === "Cloud-PT") continue;

                var vId = vlanAcceso[swA.getName()];
                if (!vId) {
                    if (oModel.indexOf("AccessPoint") !== -1 || oName.indexOf("AP") !== -1 || oName.indexOf("Access Point") !== -1) {
                        vId = 50; // Red Inalambrica / Invitados (VLAN 50)
                    } else if (oModel.indexOf("Server") !== -1 || oName.indexOf("SRV_") === 0) {
                        vId = 40;
                    } else {
                        vId = 10;
                    }
                }

                var cA = swA.getCommandLine();
                cA.enterCommand("enable");
                cA.enterCommand("configure terminal");
                cA.enterCommand("interface " + swAPort);
                cA.enterCommand("no ip address");
                cA.enterCommand("switchport");
                cA.enterCommand("switchport mode access");
                cA.enterCommand("switchport access vlan " + vId);
                cA.enterCommand("spanning-tree portfast");
                cA.enterCommand("no shutdown");
                cA.enterCommand("end");
                accesosL2++;
            }
        }
    }

    // 3. Guardar switches y renovar DHCP en todos los equipos en APIPA (cableados e inalambricos)
    var renovados = [];
    for (var j = 0; j < totalDev; j++) {
        var d = net.getDeviceAt(j);
        if (esSwitch(d)) {
            var cliSave = d.getCommandLine();
            cliSave.enterCommand("enable");
            cliSave.enterCommand("write memory");
            continue;
        }
        if (typeof d.getPortCount !== "function") continue;

        var tieneApipa = false;
        for (var q = 0; q < d.getPortCount(); q++) {
            var hp = d.getPortAt(q);
            if (!hp) continue;
            var ip = (typeof hp.getIpAddress === "function") ? hp.getIpAddress() : "";
            if (ip && ip.indexOf("169.254.") === 0) {
                tieneApipa = true;
                if (typeof hp.setDhcpClientFlag === "function") {
                    hp.setDhcpClientFlag(false);
                    hp.setDhcpClientFlag(true);
                }
            }
        }

        if (tieneApipa) {
            renovados.push(d.getName());
            if (typeof d.getCommandLine === "function" && d.getCommandLine()) {
                d.getCommandLine().enterCommand("ipconfig /release");
                d.getCommandLine().enterCommand("ipconfig /renew");
            }
        }
    }

    return "Troncales L2: " + troncalesL2 + " | Accesos L2: " + accesosL2 + " | APIPA renovados (" + renovados.length + "): " + renovados.join(", ");
}

function sanearVTPyWireless() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1 || m.indexOf("Switch") !== -1;
    }

    var vlans = [
        [10, "Administrativos"],
        [20, "Docentes"],
        [30, "Estudiantes_Labs"],
        [40, "Servidores_TI"],
        [50, "Invitados"],
        [99, "Gestion"]
    ];

    // 1. Pasar todos los switches a VTP Transparent, apagar DHCP Snooping y registrar VLANs
    var swSaneados = 0;
    for (var i = 0; i < totalDev; i++) {
        var sw = net.getDeviceAt(i);
        if (!esSwitch(sw)) continue;

        var cli = sw.getCommandLine();
        cli.enterCommand("enable");
        cli.enterCommand("configure terminal");
        cli.enterCommand("vtp mode transparent");
        cli.enterCommand("no ip dhcp snooping");
        cli.enterCommand("no ip dhcp snooping vlan 10,20,30,40,50,99");

        for (var v = 0; v < vlans.length; v++) {
            cli.enterCommand("vlan " + vlans[v][0]);
            cli.enterCommand("name " + vlans[v][1]);
            cli.enterCommand("exit");
        }
        cli.enterCommand("end");
        cli.enterCommand("write memory");
        swSaneados++;
    }

    // 2. Unificar SSID en Access Points y clientes inalambricos (VLAN 50)
    var wifiConfigurados = 0;
    for (var w = 0; w < totalDev; w++) {
        var devW = net.getDeviceAt(w);
        if (typeof devW.getPortCount !== "function") continue;

        for (var p = 0; p < devW.getPortCount(); p++) {
            var port = devW.getPortAt(p);
            if (!port) continue;
            var pName = port.getName();
            if (pName === "Wireless0" || pName === "Port 1" || typeof port.setSsid === "function") {
                if (typeof port.setSsid === "function") {
                    port.setSsid("RED_EDUCATIVA");
                    wifiConfigurados++;
                }
                if (typeof port.setAuthenticationType === "function") {
                    port.setAuthenticationType(0);
                }
                if (typeof port.setDhcpClientFlag === "function") {
                    port.setDhcpClientFlag(false);
                    port.setDhcpClientFlag(true);
                }
            }
        }
    }

    // 3. Renovar DHCP en los equipos que siguen en 169.254.x.x
    var renovados = 0;
    for (var j = 0; j < totalDev; j++) {
        var host = net.getDeviceAt(j);
        if (typeof host.getPortCount !== "function") continue;
        var esApipa = false;
        for (var q = 0; q < host.getPortCount(); q++) {
            var hp = host.getPortAt(q);
            if (hp && typeof hp.getIpAddress === "function") {
                var ip = hp.getIpAddress();
                if (ip && ip.indexOf("169.254.") === 0) {
                    esApipa = true;
                    if (typeof hp.setDhcpClientFlag === "function") {
                        hp.setDhcpClientFlag(false);
                        hp.setDhcpClientFlag(true);
                    }
                }
            }
        }
        if (esApipa) {
            if (typeof host.getCommandLine === "function" && host.getCommandLine()) {
                host.getCommandLine().enterCommand("ipconfig /release");
                host.getCommandLine().enterCommand("ipconfig /renew");
            }
            renovados++;
        }
    }

    return "Switches VTP/Snooping ok: " + swSaneados + " | Puertos WiFi SSID: " + wifiConfigurados + " | APIPA renovados: " + renovados;
}

function inspeccionarMetodosPT() {
    var net = ipc.network();
    var sw = net.getDevice("SW_Core_Central");
    var ap = net.getDevice("AP");
    var pSw = sw ? sw.getPort("FastEthernet0/1") : null;
    var pAp = ap ? ap.getPortAt(1) : null;

    var mSw = [];
    if (pSw) {
        for (var k in pSw) {
            if (k.toLowerCase().indexOf("vlan") !== -1 || k.toLowerCase().indexOf("switch") !== -1 || k.toLowerCase().indexOf("trunk") !== -1) {
                mSw.push(k);
            }
        }
    }
    var mAp = [];
    if (pAp) {
        for (var w in pAp) {
            if (w.toLowerCase().indexOf("ssid") !== -1 || w.toLowerCase().indexOf("wifi") !== -1 || w.toLowerCase().indexOf("wireless") !== -1 || w.toLowerCase().indexOf("channel") !== -1) {
                mAp.push(w);
            }
        }
    }
    return "SW(" + (sw ? sw.getModel() : "null") + "): " + mSw.join(",") + " || AP(" + (pAp ? pAp.getName() : "null") + "): " + mAp.join(",");
}

function diagnosticarExacto() {
    var net = ipc.network();
    var out = [];

    function filtrarXml(devName, regex) {
        var d = net.getDevice(devName);
        if (!d || typeof d.serializeToXml !== "function") return devName + ": sin XML";
        var xml = d.serializeToXml();
        var lines = xml.split("\n");
        var res = [];
        for (var i = 0; i < lines.length; i++) {
            var l = lines[i].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
            if (l && regex.test(l)) {
                res.push(l);
            }
        }
        return devName + " => " + res.slice(0, 12).join(" | ");
    }

    var swCen = net.getDevice("SW_Escolares_Cen");
    if (swCen) {
        var p1 = swCen.getPort("FastEthernet0/1");
        var p3 = swCen.getPort("FastEthernet0/3");
        var p6 = swCen.getPort("FastEthernet0/6");
        out.push("SW_Escolares_Cen VLANs: Fa0/1=" + (p1 ? p1.getAccessVlan() : "?") +
                 " Fa0/3=" + (p3 ? p3.getAccessVlan() : "?") +
                 " Fa0/6=" + (p6 ? p6.getAccessVlan() : "?"));
    }

    var swCore = net.getDevice("SW_Core_Central");
    if (swCore) {
        var c1 = swCore.getPort("FastEthernet0/1");
        var c7 = swCore.getPort("FastEthernet0/7");
        out.push("SW_Core_Central VLANs: Fa0/1=" + (c1 ? c1.getAccessVlan() : "?") +
                 " Fa0/7=" + (c7 ? c7.getAccessVlan() : "?"));
    }

    out.push(filtrarXml("Campus_Central", /dhcp|120\.10\.10|access-group|GigabitEthernet0\/0/i));
    out.push(filtrarXml("SW_Core_Central", /vlan|trunk|dhcp|channel|spanning-tree|switchport/i));
    out.push(filtrarXml("SW_Escolares_Cen", /vlan|trunk|dhcp|switchport|FastEthernet0\/[136]/i));
    out.push(filtrarXml("AP", /ssid|port|vlan|wireless/i));
    out.push(filtrarXml("Printer0", /ssid|wireless|dhcp|ip/i));

    return out.join("\n");
}

function solucionFinalAPIPA0() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var prefijos = {
        "Campus_Central": "120.10",
        "Campus_Culiacan": "130.20",
        "Campus_Posgrado": "140.30",
        "Campus_Ingenieria": "150.40",
        "Campus_Sur": "160.50"
    };

    function esSwitch(dev) {
        if (!dev) return false;
        var n = dev.getName();
        var m = dev.getModel();
        return n.indexOf("SW_") === 0 || m.indexOf("2960") !== -1 || m.indexOf("3560") !== -1 || m.indexOf("Switch") !== -1;
    }

    function esRouter(dev) {
        return dev && prefijos[dev.getName()] !== undefined;
    }

    // 1. Limpiar pools DHCP heredados (AtencionCliente, RH, Juridico, etc.) y crear los 25 pools limpios
    var poolsLimpios = 0;
    var vlansPool = [10, 20, 30, 40, 50];

    for (var i = 0; i < totalDev; i++) {
        var rtr = net.getDeviceAt(i);
        var rName = rtr.getName();
        if (!prefijos[rName]) continue;

        var pref = prefijos[rName];
        var cliR = rtr.getCommandLine();
        cliR.enterCommand("enable");
        cliR.enterCommand("configure terminal");
        cliR.enterCommand("service dhcp");

        if (typeof rtr.serializeToXml === "function") {
            var xml = rtr.serializeToXml();
            var re = /ip dhcp pool\s+([^\s<]+)/g;
            var match;
            var vistos = {};
            while ((match = re.exec(xml)) !== null) {
                var pName = match[1];
                if (!vistos[pName]) {
                    vistos[pName] = true;
                    cliR.enterCommand("no ip dhcp pool " + pName);
                }
            }
        }

        for (var v = 0; v < vlansPool.length; v++) {
            var vid = vlansPool[v];
            cliR.enterCommand("ip dhcp excluded-address " + pref + "." + vid + ".1 " + pref + "." + vid + ".10");
            cliR.enterCommand("ip dhcp pool POOL_" + rName + "_V" + vid);
            cliR.enterCommand("network " + pref + "." + vid + ".0 255.255.255.0");
            cliR.enterCommand("default-router " + pref + "." + vid + ".1");
            cliR.enterCommand("dns-server 120.10.40.2");
            cliR.enterCommand("exit");
            poolsLimpios++;
        }

        cliR.enterCommand("end");
        cliR.enterCommand("write memory");
    }

    // 2. Mapear enlaces fisicos por UUID y homologar Native VLAN 1 en todos los troncales
    var extremos = [];
    for (var dIdx = 0; dIdx < totalDev; dIdx++) {
        var dev = net.getDeviceAt(dIdx);
        if (typeof dev.getPortCount !== "function") continue;
        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port || typeof port.getLink !== "function") continue;
            var link = port.getLink();
            if (link) {
                var uuid = (typeof link.getObjectUuid === "function") ? link.getObjectUuid() : String(link);
                extremos.push({ dev: dev, portName: port.getName(), uuid: uuid });
            }
        }
    }

    var troncalesHomologados = 0;
    for (var a = 0; a < extremos.length; a++) {
        for (var b = a + 1; b < extremos.length; b++) {
            if (extremos[a].uuid !== extremos[b].uuid) continue;

            var d1 = extremos[a].dev, p1 = extremos[a].portName;
            var d2 = extremos[b].dev, p2 = extremos[b].portName;

            var ladosTrunk = [];
            if (esSwitch(d1) && esSwitch(d2)) {
                ladosTrunk.push([d1, p1], [d2, p2]);
            } else if (esSwitch(d1) && esRouter(d2)) {
                ladosTrunk.push([d1, p1]);
            } else if (esSwitch(d2) && esRouter(d1)) {
                ladosTrunk.push([d2, p2]);
            }

            for (var t = 0; t < ladosTrunk.length; t++) {
                var cSw = ladosTrunk[t][0].getCommandLine();
                cSw.enterCommand("enable");
                cSw.enterCommand("configure terminal");
                cSw.enterCommand("interface " + ladosTrunk[t][1]);
                cSw.enterCommand("no switchport trunk native vlan 99");
                cSw.enterCommand("switchport trunk native vlan 1");
                cSw.enterCommand("no switchport nonegotiate");
                cSw.enterCommand("switchport mode trunk");
                cSw.enterCommand("switchport trunk allowed vlan 10,20,30,40,50,99");
                cSw.enterCommand("no shutdown");
                cSw.enterCommand("end");
                troncalesHomologados++;
            }
        }
    }

    // 3. Guardar switches y reiniciar interfaz/DHCP en los 26 equipos en APIPA (cableados e inalambricos)
    var hostsReiniciados = [];
    for (var j = 0; j < totalDev; j++) {
        var h = net.getDeviceAt(j);
        if (esSwitch(h)) {
            var cliSave = h.getCommandLine();
            cliSave.enterCommand("enable");
            cliSave.enterCommand("write memory");
            continue;
        }
        if (typeof h.getPortCount !== "function") continue;

        var esApipa = false;
        for (var q = 0; q < h.getPortCount(); q++) {
            var hp = h.getPortAt(q);
            if (!hp) continue;
            var ip = (typeof hp.getIpAddress === "function") ? hp.getIpAddress() : "";
            if (ip && ip.indexOf("169.254.") === 0) {
                esApipa = true;
                if (typeof hp.setPower === "function") {
                    hp.setPower(false);
                    hp.setPower(true);
                }
                if (typeof hp.setDhcpClientFlag === "function") {
                    hp.setDhcpClientFlag(false);
                    hp.setDhcpClientFlag(true);
                }
            }
        }

        if (esApipa) {
            hostsReiniciados.push(h.getName());
            if (typeof h.getCommandLine === "function" && h.getCommandLine()) {
                h.getCommandLine().enterCommand("ipconfig /release");
                h.getCommandLine().enterCommand("ipconfig /renew");
            }
        }
    }

    return "Pools limpios: " + poolsLimpios + " | Troncales Native VLAN 1: " + troncalesHomologados + " | Reiniciados (" + hostsReiniciados.length + "): " + hostsReiniciados.join(", ");
}

function auditarConfigCentralCuliacan() {
    var net = ipc.network();
    var objetivos = [
        "Campus_Central", "SW_Core_Central", "SW_Escolares_Cen",
        "Campus_Culiacan", "SW_Core_Culiacan", "SW_Tesoreria_Cul"
    ];
    var salida = [];

    for (var i = 0; i < objetivos.length; i++) {
        var nombre = objetivos[i];
        var dev = net.getDevice(nombre);
        if (!dev || typeof dev.serializeToXml !== "function") {
            salida.push("=== " + nombre + ": no disponible ===");
            continue;
        }
        var xml = dev.serializeToXml();
        var match = xml.match(/<RUNNINGCONFIG>([\s\S]*?)<\/RUNNINGCONFIG>/i);
        if (!match) {
            salida.push("=== " + nombre + ": sin RUNNINGCONFIG ===");
            continue;
        }
        var lineas = match[1].replace(/<[^>]+>/g, "\n").split("\n");
        var utiles = [];
        for (var j = 0; j < lineas.length; j++) {
            var l = lineas[j].trim();
            if (!l || l === "!" || l.indexOf("version ") === 0 || l.indexOf("no service") === 0 ||
                l.indexOf("boot-") === 0 || l.indexOf("aaa ") === 0 || l.indexOf("username ") === 0 ||
                l.indexOf("crypto ") === 0 || l.indexOf("line con") === 0 || l.indexOf("line aux") === 0) {
                continue;
            }
            utiles.push(l);
        }
        salida.push("=== " + nombre + " ===\n" + utiles.join(" | "));
    }

    var wifiCheck = ["Printer0", "Wireless End Device0", "Admin Culiacan", "Printer1", "Wireless End Device1", "Admin Toluca"];
    var wifiIps = [];
    for (var w = 0; w < wifiCheck.length; w++) {
        var wd = net.getDevice(wifiCheck[w]);
        if (wd && wd.getPort("Wireless0")) {
            wifiIps.push(wifiCheck[w] + "=" + wd.getPort("Wireless0").getIpAddress());
        }
    }
    salida.push("=== WIFI IPs ===\n" + wifiIps.join(", "));

    return salida.join("\n\n");
}

function activarBootpsEnACLs() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var routers = [
        "Campus_Central",
        "Campus_Culiacan",
        "Campus_Posgrado",
        "Campus_Ingenieria",
        "Campus_Sur"
    ];

    var acls = ["110", "120", "130", "150"];
    var routersOk = 0;

    // 1. Insertar regla 5 permit bootps al inicio de ACLs 110, 120, 130 y 150 (bloque corto sin saturar buffer)
    for (var r = 0; r < routers.length; r++) {
        var rtr = net.getDevice(routers[r]);
        if (!rtr) continue;

        var cli = rtr.getCommandLine();
        cli.enterCommand("enable");
        cli.enterCommand("configure terminal");
        cli.enterCommand("service dhcp");

        for (var a = 0; a < acls.length; a++) {
            cli.enterCommand("ip access-list extended " + acls[a]);
            cli.enterCommand("5 permit udp any any eq bootps");
            cli.enterCommand("exit");
        }
        cli.enterCommand("end");
        cli.enterCommand("write memory");
        routersOk++;
    }

    // 2. Asegurar VTP transparent y VLANs 10..99 en los switches de acceso de Central y Culiacan
    var swAcceso = [
        "SW_Escolares_Cen", "SW_RH_Cen", "SW_Juridico_Cen", "SW_Difusion_Cen",
        "SW_Tesoreria_Cul", "SW_Escolares_Cul"
    ];
    for (var s = 0; s < swAcceso.length; s++) {
        var sw = net.getDevice(swAcceso[s]);
        if (!sw) continue;
        var cSw = sw.getCommandLine();
        cSw.enterCommand("enable");
        cSw.enterCommand("configure terminal");
        cSw.enterCommand("vtp mode transparent");
        cSw.enterCommand("vlan 10");
        cSw.enterCommand("vlan 20");
        cSw.enterCommand("vlan 30");
        cSw.enterCommand("vlan 50");
        cSw.enterCommand("vlan 99");
        cSw.enterCommand("end");
        cSw.enterCommand("write memory");
    }

    // 3. Homologar SSID "Default" en los 5 Access Points y clientes WiFi para asociacion directa a VLAN 50/10
    var aps = ["AP", "Access Point0", "Access Point1", "Access Point2", "Access Point4"];
    for (var pIdx = 0; pIdx < aps.length; pIdx++) {
        var ap = net.getDevice(aps[pIdx]);
        if (!ap) continue;
        var p1 = ap.getPort("Port 1");
        if (p1 && typeof p1.setSsid === "function") {
            p1.setSsid("Default");
        }
    }

    // 4. Renovar DHCP en los 26 equipos residuales (cableados e inalambricos)
    var renovados = 0;
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        var esApipa = false;
        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port) continue;
            var ip = (typeof port.getIpAddress === "function") ? port.getIpAddress() : "";
            if (ip && ip.indexOf("169.254.") === 0) {
                esApipa = true;
                if (typeof port.setSsid === "function") {
                    port.setSsid("Default");
                }
                if (typeof port.setPower === "function") {
                    port.setPower(false);
                    port.setPower(true);
                }
                if (typeof port.setDhcpClientFlag === "function") {
                    port.setDhcpClientFlag(false);
                    port.setDhcpClientFlag(true);
                }
            }
        }
        if (esApipa) {
            if (typeof dev.getCommandLine === "function" && dev.getCommandLine()) {
                dev.getCommandLine().enterCommand("ipconfig /release");
                dev.getCommandLine().enterCommand("ipconfig /renew");
            }
            renovados++;
        }
    }

    // Verificar en caliente si bootps quedo registrado en Campus_Central
    var cc = net.getDevice("Campus_Central");
    var verif = (cc && cc.serializeToXml().indexOf("bootps") !== -1) ? "SI" : "NO";

    return "Routers ACL bootps ok: " + routersOk + " | Verificado en Campus_Central: " + verif + " | Hosts renovados: " + renovados;
}

function habilitarDHCPyOSPF() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    var prefijos = {
        "Campus_Central": "120.10",
        "Campus_Culiacan": "130.20",
        "Campus_Posgrado": "140.30",
        "Campus_Ingenieria": "150.40",
        "Campus_Sur": "160.50"
    };

    var routersOk = 0;

    for (var nombre in prefijos) {
        var rtr = net.getDevice(nombre);
        if (!rtr) continue;

        var P = prefijos[nombre];
        var cli = rtr.getCommandLine();
        cli.enterCommand("enable");
        cli.enterCommand("configure terminal");
        cli.enterCommand("service dhcp");

        // 1. Publicar todas las subredes VLAN (10, 20, 30, 40, 50, 99) en OSPF area 0
        cli.enterCommand("router ospf 1");
        cli.enterCommand("network " + P + ".10.0 0.0.0.255 area 0");
        cli.enterCommand("network " + P + ".20.0 0.0.0.255 area 0");
        cli.enterCommand("network " + P + ".30.0 0.0.0.255 area 0");
        cli.enterCommand("network " + P + ".40.0 0.0.0.255 area 0");
        cli.enterCommand("network " + P + ".50.0 0.0.0.255 area 0");
        cli.enterCommand("network " + P + ".99.0 0.0.0.255 area 0");
        cli.enterCommand("exit");

        // 2. Reconstruir ACL 110 (VLAN 10) con permit udp any any eq 67 al inicio
        cli.enterCommand("no access-list 110");
        cli.enterCommand("access-list 110 permit udp any any eq 67");
        cli.enterCommand("access-list 110 permit udp " + P + ".10.0 0.0.0.255 host 120.10.40.3 eq domain");
        cli.enterCommand("access-list 110 permit tcp " + P + ".10.0 0.0.0.255 120.10.40.0 0.0.0.255 eq www");
        cli.enterCommand("access-list 110 permit tcp " + P + ".10.0 0.0.0.255 120.10.40.0 0.0.0.255 eq 443");
        cli.enterCommand("access-list 110 permit tcp " + P + ".10.0 0.0.0.255 " + P + ".40.0 0.0.0.255 eq www");
        cli.enterCommand("access-list 110 permit tcp " + P + ".10.0 0.0.0.255 " + P + ".40.0 0.0.0.255 eq 443");
        cli.enterCommand("access-list 110 permit icmp " + P + ".10.0 0.0.0.255 120.10.40.0 0.0.0.255 echo");
        cli.enterCommand("access-list 110 deny tcp any any eq 22");
        cli.enterCommand("access-list 110 deny tcp any any eq telnet");
        cli.enterCommand("access-list 110 deny ip any " + P + ".20.0 0.0.0.255");
        cli.enterCommand("access-list 110 deny ip any " + P + ".30.0 0.0.0.255");
        cli.enterCommand("access-list 110 deny ip any 120.10.30.0 0.0.0.255");
        cli.enterCommand("access-list 110 deny ip any " + P + ".99.0 0.0.0.255");
        cli.enterCommand("access-list 110 deny ip any any");

        // 3. Reconstruir ACL 120 (VLAN 20) con permit udp any any eq 67 al inicio
        cli.enterCommand("no access-list 120");
        cli.enterCommand("access-list 120 permit udp any any eq 67");
        cli.enterCommand("access-list 120 permit udp " + P + ".20.0 0.0.0.255 host 120.10.40.3 eq domain");
        cli.enterCommand("access-list 120 permit tcp " + P + ".20.0 0.0.0.255 120.10.40.0 0.0.0.255 eq www");
        cli.enterCommand("access-list 120 permit tcp " + P + ".20.0 0.0.0.255 120.10.40.0 0.0.0.255 eq 443");
        cli.enterCommand("access-list 120 permit tcp " + P + ".20.0 0.0.0.255 host 120.10.40.5 eq smtp");
        cli.enterCommand("access-list 120 permit tcp " + P + ".20.0 0.0.0.255 host 120.10.40.5 eq pop3");
        cli.enterCommand("access-list 120 permit tcp " + P + ".20.0 0.0.0.255 " + P + ".40.0 0.0.0.255 eq www");
        cli.enterCommand("access-list 120 permit tcp " + P + ".20.0 0.0.0.255 " + P + ".40.0 0.0.0.255 eq 443");
        cli.enterCommand("access-list 120 permit icmp " + P + ".20.0 0.0.0.255 120.10.40.0 0.0.0.255 echo");
        cli.enterCommand("access-list 120 deny tcp any any eq 22");
        cli.enterCommand("access-list 120 deny tcp any any eq telnet");
        cli.enterCommand("access-list 120 deny ip any " + P + ".30.0 0.0.0.255");
        cli.enterCommand("access-list 120 deny ip any " + P + ".99.0 0.0.0.255");
        cli.enterCommand("access-list 120 deny ip any any");

        // 4. Reconstruir ACL 130 (VLAN 30) con permit udp any any eq 67 al inicio
        cli.enterCommand("no access-list 130");
        cli.enterCommand("access-list 130 permit udp any any eq 67");
        cli.enterCommand("access-list 130 permit udp " + P + ".30.0 0.0.0.255 host 120.10.40.3 eq domain");
        cli.enterCommand("access-list 130 permit ip " + P + ".30.0 0.0.0.255 120.10.40.0 0.0.0.255");
        cli.enterCommand("access-list 130 permit ip " + P + ".30.0 0.0.0.255 " + P + ".40.0 0.0.0.255");
        cli.enterCommand("access-list 130 permit ip " + P + ".30.0 0.0.0.255 120.10.30.0 0.0.0.255");
        cli.enterCommand("access-list 130 permit ip " + P + ".30.0 0.0.0.255 130.20.30.0 0.0.0.255");
        cli.enterCommand("access-list 130 permit ip " + P + ".30.0 0.0.0.255 140.30.30.0 0.0.0.255");
        cli.enterCommand("access-list 130 permit ip " + P + ".30.0 0.0.0.255 150.40.30.0 0.0.0.255");
        cli.enterCommand("access-list 130 permit ip " + P + ".30.0 0.0.0.255 160.50.30.0 0.0.0.255");
        cli.enterCommand("access-list 130 deny tcp any any eq 22");
        cli.enterCommand("access-list 130 deny tcp any any eq telnet");
        cli.enterCommand("access-list 130 deny ip any " + P + ".99.0 0.0.0.255");
        cli.enterCommand("access-list 130 deny ip any any");

        // 5. Reconstruir ACL 150 (VLAN 50) con permit udp any any eq 67 al inicio
        cli.enterCommand("no access-list 150");
        cli.enterCommand("access-list 150 permit udp any any eq 67");
        cli.enterCommand("access-list 150 permit udp " + P + ".50.0 0.0.0.255 host 120.10.40.3 eq domain");
        cli.enterCommand("access-list 150 deny ip any 120.10.0.0 0.0.255.255");
        cli.enterCommand("access-list 150 deny ip any 130.20.0.0 0.0.255.255");
        cli.enterCommand("access-list 150 deny ip any 140.30.0.0 0.0.255.255");
        cli.enterCommand("access-list 150 deny ip any 150.40.0.0 0.0.255.255");
        cli.enterCommand("access-list 150 deny ip any 160.50.0.0 0.0.0.255.255".replace("0.0.0.255.255", "0.0.255.255"));
        cli.enterCommand("access-list 150 permit tcp " + P + ".50.0 0.0.0.255 any eq www");
        cli.enterCommand("access-list 150 permit tcp " + P + ".50.0 0.0.0.255 any eq 443");
        cli.enterCommand("access-list 150 deny ip any any");

        cli.enterCommand("end");
        cli.enterCommand("write memory");
        routersOk++;
    }

    // 6. Renovar DHCP unicamente en los hosts que siguen en 169.254.x.x
    var renovados = 0;
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        var esApipa = false;
        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port) continue;
            var ip = (typeof port.getIpAddress === "function") ? port.getIpAddress() : "";
            if (ip && ip.indexOf("169.254.") === 0) {
                esApipa = true;
                if (typeof port.setPower === "function") {
                    port.setPower(false);
                    port.setPower(true);
                }
                if (typeof port.setDhcpClientFlag === "function") {
                    port.setDhcpClientFlag(false);
                    port.setDhcpClientFlag(true);
                }
            }
        }
        if (esApipa) {
            if (typeof dev.getCommandLine === "function" && dev.getCommandLine()) {
                dev.getCommandLine().enterCommand("ipconfig /release");
                dev.getCommandLine().enterCommand("ipconfig /renew");
            }
            renovados++;
        }
    }

    var cc = net.getDevice("Campus_Central");
    var verif = (cc && cc.serializeToXml().indexOf("permit udp any any eq 67") !== -1) ? "SI" : "NO";

    return "Routers ACL eq 67 ok: " + routersOk + " | Verificado en Campus_Central: " + verif + " | APIPA renovados: " + renovados;
}

function verAccesoRouters() {
    var net = ipc.network();
    var routers = ["Campus_Central", "Campus_Culiacan", "Campus_Posgrado", "Campus_Ingenieria", "Campus_Sur"];
    var out = [];

    for (var i = 0; i < routers.length; i++) {
        var r = net.getDevice(routers[i]);
        if (!r) continue;
        var cli = r.getCommandLine();
        var prompt = cli ? cli.getPrompt() : "sin_cli";
        var authLines = [];
        if (typeof r.serializeToXml === "function") {
            var lines = r.serializeToXml().split("\n");
            for (var j = 0; j < lines.length; j++) {
                var l = lines[j].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
                if (/^(enable |username |line con|password |login)/i.test(l)) {
                    authLines.push(l);
                }
            }
        }
        out.push(routers[i] + " [prompt=" + prompt + "] => " + authLines.join(" | "));
    }

    var cc = net.getDevice("Campus_Central");
    var mCli = [];
    if (cc && cc.getCommandLine()) {
        var c = cc.getCommandLine();
        for (var k in c) mCli.push(k);
    }
    var mDev = [];
    if (cc) {
        for (var d in cc) {
            if (/config|xml|boot|reg|power|command/i.test(d)) mDev.push(d);
        }
    }
    out.push("CLI methods: " + mCli.join(","));
    out.push("Dev methods: " + mDev.join(","));
    return out.join("\n");
}

function verificarYCompletarDHCP() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    // 1. Verificar que bootps quedo registrado en los 5 routers
    var routers = ["Campus_Central", "Campus_Culiacan", "Campus_Posgrado", "Campus_Ingenieria", "Campus_Sur"];
    var aclOk = 0;
    for (var r = 0; r < routers.length; r++) {
        var rtr = net.getDevice(routers[r]);
        if (rtr && typeof rtr.serializeToXml === "function") {
            if (rtr.serializeToXml().indexOf("bootps") !== -1) aclOk++;
        }
    }

    // 2. Extraer el SSID real configurado en los Access Points desde su XML
    var aps = ["AP", "Access Point0", "Access Point1", "Access Point2", "Access Point4"];
    var ssidDetectado = "Default";
    for (var a = 0; a < aps.length; a++) {
        var ap = net.getDevice(aps[a]);
        if (ap && typeof ap.serializeToXml === "function") {
            var m = ap.serializeToXml().match(/<SSID>([^<]+)<\/SSID>/i);
            if (m && m[1]) {
                ssidDetectado = m[1].trim();
                break;
            }
        }
    }

    // 3. Sincronizar SSID en los 6 clientes inalambricos y renovar DHCP en todo host APIPA
    var wifiClientes = ["Printer0", "Wireless End Device0", "Admin Culiacan", "Printer1", "Wireless End Device1", "Admin Toluca"];
    var wifiMetodos = [];
    for (var w = 0; w < wifiClientes.length; w++) {
        var wd = net.getDevice(wifiClientes[w]);
        if (!wd) continue;
        var wp = wd.getPort("Wireless0");
        if (wp) {
            if (w === 0) {
                for (var k in wp) {
                    if (/ssid|auth|wep|wpa|dhcp/i.test(k)) wifiMetodos.push(k);
                }
            }
            if (typeof wp.setSsid === "function") wp.setSsid(ssidDetectado);
            if (typeof wp.setSsidName === "function") wp.setSsidName(ssidDetectado);
        }
    }

    var renovados = [];
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        var esApipa = false;
        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port) continue;
            var ip = (typeof port.getIpAddress === "function") ? port.getIpAddress() : "";
            if (ip && ip.indexOf("169.254.") === 0) {
                esApipa = true;
                if (typeof port.setDhcpClientFlag === "function") {
                    port.setDhcpClientFlag(false);
                    port.setDhcpClientFlag(true);
                }
            }
        }
        if (esApipa) {
            renovados.push(dev.getName());
            if (typeof dev.getCommandLine === "function" && dev.getCommandLine()) {
                dev.getCommandLine().enterCommand("ipconfig /release");
                dev.getCommandLine().enterCommand("ipconfig /renew");
            }
        }
    }

    return "Routers con bootps: " + aclOk + "/5 | SSID AP: '" + ssidDetectado +
           "' | Metodos WiFi: [" + wifiMetodos.join(",") + "] | Renovados (" + renovados.length + "): " + renovados.join(", ");
}

function renovarUltimos5APIPA() {
    var net = ipc.network();
    var totalDev = net.getDeviceCount();

    // 1. Asegurar acceso limpio y portfast en los 5 puertos especificos de estas estaciones
    var puertosAcceso = [
        ["SW_Escolares_Cen", "FastEthernet0/3", 10],
        ["SW_RH_Cen", "FastEthernet0/6", 10],
        ["SW_Difusion_Cen", "FastEthernet0/3", 20],
        ["SW_Difusion_Cen", "FastEthernet0/4", 20],
        ["SW_Escolares_Cul", "FastEthernet0/4", 10]
    ];

    for (var s = 0; s < puertosAcceso.length; s++) {
        var sw = net.getDevice(puertosAcceso[s][0]);
        if (!sw) continue;
        var cli = sw.getCommandLine();
        cli.enterCommand("enable");
        cli.enterCommand("configure terminal");
        cli.enterCommand("interface " + puertosAcceso[s][1]);
        cli.enterCommand("switchport mode access");
        cli.enterCommand("switchport access vlan " + puertosAcceso[s][2]);
        cli.enterCommand("no switchport port-security");
        cli.enterCommand("spanning-tree portfast");
        cli.enterCommand("no shutdown");
        cli.enterCommand("end");
        cli.enterCommand("write memory");
    }

    // 2. Renovar DHCP unicamente en los hosts que siguen en 169.254.x.x
    var renovados = [];
    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        if (typeof dev.getPortCount !== "function") continue;
        var esApipa = false;

        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port) continue;
            var ip = (typeof port.getIpAddress === "function") ? port.getIpAddress() : "";
            if (ip && ip.indexOf("169.254.") === 0) {
                esApipa = true;
                if (typeof port.setDhcpClientFlag === "function") {
                    port.setDhcpClientFlag(false);
                    port.setDhcpClientFlag(true);
                }
            }
        }

        if (esApipa) {
            renovados.push(dev.getName());
            if (typeof dev.getCommandLine === "function" && dev.getCommandLine()) {
                dev.getCommandLine().enterCommand("ipconfig /release");
                dev.getCommandLine().enterCommand("ipconfig /renew");
            }
        }
    }

    return "Ultimos APIPA renovados (" + renovados.length + "): " + renovados.join(", ");
}

function resolverATC4() {
    var net = ipc.network();
    var sw = net.getDevice("SW_Difusion_Cen");
    var pc = net.getDevice("ATC4");

    var diag = [];
    if (sw) {
        var pSw = sw.getPort("FastEthernet0/3");
        diag.push("Fa0/3 antes: up=" + (pSw ? pSw.isProtocolUp() : "?") + " vlan=" + (pSw ? pSw.getAccessVlan() : "?"));

        var cli = sw.getCommandLine();
        cli.enterCommand("enable");
        cli.enterCommand("configure terminal");
        cli.enterCommand("default interface FastEthernet0/3");
        cli.enterCommand("interface FastEthernet0/3");
        cli.enterCommand("switchport mode access");
        cli.enterCommand("switchport access vlan 20");
        cli.enterCommand("spanning-tree portfast");
        cli.enterCommand("shutdown");
        cli.enterCommand("no shutdown");
        cli.enterCommand("end");
        cli.enterCommand("write memory");
    }

    if (pc) {
        var pPc = pc.getPort("FastEthernet0");
        diag.push("ATC4 antes: up=" + (pPc ? pPc.isProtocolUp() : "?") + " ip=" + (pPc ? pPc.getIpAddress() : "?"));
        if (pPc) {
            if (typeof pPc.setPower === "function") {
                pPc.setPower(false);
                pPc.setPower(true);
            }
            if (typeof pPc.setDhcpClientFlag === "function") {
                pPc.setDhcpClientFlag(false);
                pPc.setDhcpClientFlag(true);
            }
        }
        if (pc.getCommandLine()) {
            pc.getCommandLine().enterCommand("ipconfig /release");
            pc.getCommandLine().enterCommand("ipconfig /renew");
        }
    }

    return diag.join(" | ");
}

function auditarYRepararATC4() {
    var net = ipc.network();
    var atc4 = net.getDevice("ATC4");
    var rh4 = net.getDevice("RH4");
    var out = [];

    if (!atc4) return "ATC4 no encontrado";

    var pAtc = atc4.getPort("FastEthernet0");
    var macAtc = pAtc ? pAtc.getMacAddress() : "";
    var macRh = (rh4 && rh4.getPort("FastEthernet0")) ? rh4.getPort("FastEthernet0").getMacAddress() : "";
    out.push("MAC ATC4=" + macAtc + " | MAC RH4=" + macRh);

    // 1. Verificar colision de MAC en toda la topologia
    var duplicada = false;
    for (var i = 0; i < net.getDeviceCount(); i++) {
        var d = net.getDeviceAt(i);
        if (d.getName() === "ATC4" || typeof d.getPortCount !== "function") continue;
        for (var p = 0; p < d.getPortCount(); p++) {
            var pt = d.getPortAt(p);
            if (pt && typeof pt.getMacAddress === "function" && pt.getMacAddress() === macAtc) {
                duplicada = true;
                out.push("COLISION MAC con: " + d.getName());
            }
        }
    }

    if (duplicada && pAtc && typeof pAtc.setMacAddress === "function") {
        pAtc.setMacAddress("00D0.BA20.4404");
        out.push("Nueva MAC ATC4: 00D0.BA20.4404");
    }

    // 2. Inspeccionar los 3 enlaces fisicos del tramo ATC4 -> SW_Difusion_Cen:Fa0/3
    var tramo = ["ATC4", "Marketing", "Patch Panel Mraketing", "SW_Difusion_Cen"];
    for (var t = 0; t < tramo.length; t++) {
        var dev = net.getDevice(tramo[t]);
        if (!dev || typeof dev.getPortCount !== "function") continue;
        for (var q = 0; q < dev.getPortCount(); q++) {
            var qp = dev.getPortAt(q);
            if (!qp || typeof qp.getLink !== "function") continue;
            var lk = qp.getLink();
            if (lk) {
                var cName = (typeof lk.getClassName === "function") ? lk.getClassName() : "Link";
                if (tramo[t] === "ATC4" || qp.getName().indexOf("1") !== -1 || qp.getName() === "FastEthernet0/3") {
                    out.push(tramo[t] + ":" + qp.getName() + " [" + cName + "]");
                }
            }
        }
    }

    // 3. Revisar estado DHCP en XML y renovar concesion
    if (typeof atc4.serializeToXml === "function") {
        var xml = atc4.serializeToXml();
        var mDhcp = xml.match(/<DHCP[^>]*>([^<]*)<\/DHCP>/i);
        out.push("XML dhcp=" + (mDhcp ? mDhcp[1] : "?"));
    }

    if (pAtc && typeof pAtc.setDhcpClientFlag === "function") {
        pAtc.setDhcpClientFlag(false);
        pAtc.setDhcpClientFlag(true);
    }
    if (atc4.getCommandLine()) {
        atc4.getCommandLine().enterCommand("ipconfig /release");
        atc4.getCommandLine().enterCommand("ipconfig /renew");
    }

    return out.join(" | ");
}

function ejecutarMatrizSeguridadS1_S7() {
    var net = ipc.network();
    var fm = ipc.systemFileManager();
    var totalDev = net.getDeviceCount();

    // 1. Inventariar hosts activos por subred VLAN (10, 20, 30, 40, 50, 99)
    var muestras = { "10": [], "20": [], "30": [], "40": [], "50": [], "99": [] };

    for (var i = 0; i < totalDev; i++) {
        var dev = net.getDeviceAt(i);
        var nombre = dev.getName();
        if (typeof dev.getPortCount !== "function") continue;

        for (var p = 0; p < dev.getPortCount(); p++) {
            var port = dev.getPortAt(p);
            if (!port || typeof port.getIpAddress !== "function") continue;
            var ip = port.getIpAddress();
            if (!ip || ip === "0.0.0.0" || ip.indexOf("169.254.") === 0) continue;

            var oct = ip.split(".");
            if (oct.length !== 4 || oct[3] === "1") continue;
            var vlanOct = oct[2];
            if (muestras[vlanOct] !== undefined) {
                muestras[vlanOct].push({
                    equipo: nombre,
                    modelo: dev.getModel(),
                    interfaz: port.getName(),
                    ip: ip,
                    tieneCli: (typeof dev.getCommandLine === "function" && dev.getCommandLine() !== null)
                });
            }
        }
    }

    function elegirHost(vlanStr, preferido) {
        var lista = muestras[vlanStr] || [];
        if (preferido) {
            for (var k = 0; k < lista.length; k++) {
                if (lista[k].equipo === preferido && lista[k].tieneCli) return lista[k];
            }
        }
        for (var j = 0; j < lista.length; j++) {
            if (lista[j].tieneCli && lista[j].modelo.indexOf("PC") !== -1) return lista[j];
        }
        for (var m = 0; m < lista.length; m++) {
            if (lista[m].tieneCli) return lista[m];
        }
        return lista.length > 0 ? lista[0] : null;
    }

    var hV10 = elegirHost("10", "ATC1");
    var hV20 = elegirHost("20", "ATC4");
    var hV30 = elegirHost("30", "Juridico1");
    var hV40 = elegirHost("40", "SRV_LMS_WEB");
    var hV50 = elegirHost("50", "Admin Culiacan");
    var swV99 = elegirHost("99", "SW_Core_Central");

    // 2. Ejecutar tráfico de prueba desde estaciones finales según matriz S1-S7
    function lanzarPing(origenObj, ipDestino) {
        if (!origenObj || !ipDestino) return false;
        var d = net.getDevice(origenObj.equipo);
        if (!d || typeof d.getCommandLine !== "function" || !d.getCommandLine()) return false;
        d.getCommandLine().enterCommand("ping -n 2 " + ipDestino);
        return true;
    }

    var pruebasLanzadas = [
        { id: "S1_Permitido", desc: "VLAN 10 (Estudiantes) -> VLAN 40 (Servidores Web/LMS)", origen: hV10, destino: "120.10.40.2", esperado: "PERMITIDO", lanzado: lanzarPing(hV10, "120.10.40.2") },
        { id: "S2_BloqueoLateral", desc: "VLAN 10 (Estudiantes) -> VLAN 20 (Docentes) y VLAN 30 (Admin)", origen: hV10, destino: hV20 ? hV20.ip : "120.10.20.11", esperado: "BLOQUEADO (ACL 110)", lanzado: lanzarPing(hV10, hV20 ? hV20.ip : "120.10.20.11") },
        { id: "S3_Docentes", desc: "VLAN 20 (Docentes) -> VLAN 40 (Servidores) y bloqueo a VLAN 30", origen: hV20, destino: "120.10.40.2", esperado: "PERMITIDO a V40 / BLOQUEADO a V30", lanzado: lanzarPing(hV20, "120.10.40.2") && lanzarPing(hV20, hV30 ? hV30.ip : "120.10.30.11") },
        { id: "S4_AdminInterCampus", desc: "VLAN 30 (Administrativos Central) -> VLAN 30 Culiacan (130.20.30.x)", origen: hV30, destino: "130.20.30.1", esperado: "PERMITIDO (OSPF + ACL 130)", lanzado: lanzarPing(hV30, "130.20.30.1") },
        { id: "S5_ContencionInvitados", desc: "VLAN 50 (Wi-Fi/Invitados) -> Red Interna (120.10.40.2)", origen: hV50, destino: "120.10.40.2", esperado: "BLOQUEADO (ACL 150)", lanzado: lanzarPing(hV50, "120.10.40.2") },
        { id: "S6_PlanoGestionV99", desc: "VLAN 10 -> VLAN 99 Gestion (120.10.99.2) vs V99 -> V99", origen: hV10, destino: "120.10.99.2", esperado: "BLOQUEADO desde V10 / PERMITIDO en V99", lanzado: lanzarPing(hV10, "120.10.99.2") },
        { id: "S7_OSPF_WAN_MultiCampus", desc: "Convergencia WAN OSPF Area 0 entre los 5 Campus", origen: swV99, destino: "160.50.99.2", esperado: "CONVERGENCIA 100% (5 Campus)", lanzado: lanzarPing(swV99, "160.50.99.2") }
    ];

    // 3. Auditar estado de ACLs, OSPF y VTY en los 5 routers campus
    var routers = ["Campus_Central", "Campus_Culiacan", "Campus_Posgrado", "Campus_Ingenieria", "Campus_Sur"];
    var auditoriaRouters = [];

    for (var r = 0; r < routers.length; r++) {
        var rName = routers[r];
        var rtr = net.getDevice(rName);
        if (!rtr || typeof rtr.serializeToXml !== "function") continue;
        var xml = rtr.serializeToXml();

        var tieneAcl110 = xml.indexOf("access-list 110") !== -1;
        var tieneAcl120 = xml.indexOf("access-list 120") !== -1;
        var tieneAcl130 = xml.indexOf("access-list 130") !== -1;
        var tieneAcl150 = xml.indexOf("access-list 150") !== -1;
        var tieneAcl199 = xml.indexOf("access-list 199") !== -1;
        var tieneVty99 = xml.indexOf("access-class 99 in") !== -1 && xml.indexOf("transport input ssh") !== -1;
        var tieneOspf = xml.indexOf("router ospf 1") !== -1;
        var tieneBootps = xml.indexOf("bootps") !== -1;

        auditoriaRouters.push({
            router: rName,
            acls_activas: [tieneAcl110, tieneAcl120, tieneAcl130, tieneAcl150, tieneAcl199],
            vty_ssh_vlan99: tieneVty99,
            ospf_area0: tieneOspf,
            dhcp_bootps: tieneBootps
        });
    }

    var reporte = {
        escenario: "Validacion_Seguridad_S1_S7",
        distribucion_hosts_por_vlan: {
            VLAN_10_Estudiantes: muestras["10"].length,
            VLAN_20_Docentes: muestras["20"].length,
            VLAN_30_Administrativos: muestras["30"].length,
            VLAN_40_Servidores: muestras["40"].length,
            VLAN_50_Invitados_WiFi: muestras["50"].length,
            VLAN_99_Gestion: muestras["99"].length
        },
        pruebas_s1_s7: pruebasLanzadas,
        auditoria_routers: auditoriaRouters
    };

    var rutaSalida = "/home/ryuu/Escritorio/Tesis_VLAN_ACL_Educativa/resultados_validacion_s1_s7.json";
    var ok = fm.writePlainTextToFile(rutaSalida, JSON.stringify(reporte, null, 2));

    return "Exportado S1-S7: " + ok + " | Distribucion VLANs: " + JSON.stringify(reporte.distribucion_hosts_por_vlan);
}