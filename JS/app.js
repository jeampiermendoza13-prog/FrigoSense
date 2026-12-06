
// ==========================================
// FRIGOSENSE - APLICACIÓN PRINCIPAL
// ==========================================


// ==========================================
// 1. CONFIGURACIÓN DE SUPABASE
// ==========================================

const SUPABASE_URL = "https://pkkpjenovfjghwqwpanj.supabase.co";

// Coloca aquí tu clave publishable de Supabase.
// No utilices la clave service_role en el navegador.
const SUPABASE_KEY = "sb_publishable_7PFlKLV1yBQuMaixINIJxg_ZoaVBZtd";

const DISPOSITIVO_ID = 1;

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

let environmentChart = null;


// ==========================================
// 2. RELOJ
// ==========================================

function updateClock() {
    const clock = document.getElementById("clock");

    if (!clock) return;

    clock.textContent = new Date().toLocaleTimeString("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
}

updateClock();
setInterval(updateClock, 1000);


// ==========================================
// 3. CREAR GRÁFICA
// ==========================================

function createChart() {
    const canvas = document.getElementById("environmentChart");

    if (!canvas || typeof Chart === "undefined") return;

    const context = canvas.getContext("2d");

    const gradient = context.createLinearGradient(0, 0, 0, 300);

    gradient.addColorStop(0, "rgba(38, 190, 240, 0.30)");
    gradient.addColorStop(1, "rgba(38, 190, 240, 0)");

    environmentChart = new Chart(context, {
        type: "line",

        data: {
            labels: [],
            datasets: [{
                label: "Temperatura",
                data: [],
                borderColor: "#35c7f2",
                backgroundColor: gradient,
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 7,
                pointBackgroundColor: "#35c7f2",
                pointBorderColor: "#ffffff",
                pointBorderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    backgroundColor: "#172b43",
                    titleColor: "#ffffff",
                    bodyColor: "#35c7f2",
                    padding: 12,
                    displayColors: false
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: "#8193aa"
                    },
                    border: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: false,

                    grid: {
                        color: "rgba(129, 147, 170, 0.12)"
                    },

                    ticks: {
                        color: "#8193aa",
                        callback: value => value + " °C"
                    },

                    border: {
                        display: false
                    }
                }
            }
        }
    });
}


// ==========================================
// 4. ACTUALIZAR TARJETAS DE SENSORES
// ==========================================
// ==========================================
// ESTADO DE REFRIGERACIÓN
// ==========================================

function actualizarEstadoRefrigeracion(temperatura) {

    const estado = document.getElementById("refrigerationStatus");

    if (!estado) return;

    const minimoInput = document.getElementById("tempMin");
    const maximoInput = document.getElementById("tempMax");

    if (!minimoInput || !maximoInput) return;

    const actual = Number(temperatura);
    const minimo = Number(minimoInput.value);
    const maximo = Number(maximoInput.value);

    if (
        !Number.isFinite(actual) ||
        minimoInput.value === "" ||
        maximoInput.value === "" ||
        !Number.isFinite(minimo) ||
        !Number.isFinite(maximo) ||
        minimo >= maximo
    ) {
        estado.textContent = "Sin datos";
        estado.className = "refrigeration-status";
        return;
    }

    if (actual < minimo || actual > maximo) {
        estado.textContent = "CRÍTICO";
        estado.className = "refrigeration-status status-critical";
    } else {
        estado.textContent = "NORMAL";
        estado.className = "refrigeration-status status-normal";
    }
}
function updateSensorCards(medicion) {

    const temperature = document.getElementById("temperature");
    const humidity = document.getElementById("humidity");

    if (temperature) {
        temperature.textContent =
            Number(medicion.temperatura).toFixed(1);
    }

    if (humidity) {
        humidity.textContent =
            Number(medicion.humedad).toFixed(1);
    }

    // Actualizar estado de refrigeración
    actualizarEstadoRefrigeracion(medicion.temperatura);

    const demoTag = document.querySelector("#sensores .demo-tag");

    if (demoTag) {
        demoTag.textContent = "DATOS RECIBIDOS";
    }

    // Mantener las alertas originales
    verificarAlertaTemperatura(medicion.temperatura);
}


// ==========================================
// 5. ACTUALIZAR GRÁFICA
// ==========================================

function updateChart(mediciones) {
    if (!environmentChart) return;

    const ordenadas = [...mediciones].reverse();

    environmentChart.data.labels = ordenadas.map(item =>
        new Date(item.fecha_hora).toLocaleTimeString("es-PE", {
            hour: "2-digit",
            minute: "2-digit"
        })
    );

    environmentChart.data.datasets[0].data =
        ordenadas.map(item => Number(item.temperatura));

    environmentChart.update();
}


// ==========================================
// 6. CONSULTAR MEDICIONES EN SUPABASE
// ==========================================

async function loadMeasurements() {
    const { data, error } = await supabaseClient
        .from("mediciones")
        .select("temperatura, humedad, fecha_hora")
        .eq("dispositivo_id", DISPOSITIVO_ID)
        .order("fecha_hora", { ascending: false })
        .limit(20);

    if (error) {
        console.error("Error Supabase:", error.message);
        return;
    }

    if (!data || data.length === 0) {
        console.log("Esperando las primeras mediciones del ESP32.");
        return;
    }

    updateSensorCards(data[0]);
    updateChart(data);
}


// ==========================================
// 7. NAVEGACIÓN ENTRE PANTALLAS
// ==========================================

const menuLinks = document.querySelectorAll(".nav-link");

const pantallas = [
    "inicio",
    "graficas",
    "historial",
    "reportes",
    "configuracion"
];

const titulos = {
    inicio: "Inicio",
    graficas: "Gráficas",
    historial: "Historial",
    reportes: "Reportes",
    configuracion: "Configuración"
};

function mostrarPantalla(nombre) {

    if (!pantallas.includes(nombre)) {
        nombre = "inicio";
    }

    // Mostrar únicamente la pantalla seleccionada
    pantallas.forEach(id => {
        const pantalla = document.getElementById(id);

        if (pantalla) {
            pantalla.classList.toggle(
                "active-section",
                id === nombre
            );
        }
    });

    // Actualizar opción activa del menú
    menuLinks.forEach(link => {
        const activo =
            link.getAttribute("href") === "#" + nombre;

        link.classList.toggle("active", activo);
    });

    // Actualizar encabezado
    const pageTitle = document.getElementById("pageTitle");
    const pageBreadcrumb = document.getElementById("pageBreadcrumb");

    if (pageTitle) {
        pageTitle.textContent = titulos[nombre];
    }

    if (pageBreadcrumb) {
        pageBreadcrumb.textContent = "Panel / " + titulos[nombre];
    }

    // Ajustar gráfica cuando se abre su pantalla
    if (nombre === "graficas" && environmentChart) {
        setTimeout(() => {
            environmentChart.resize();
        }, 100);
    }

    // Regresar arriba
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    // Actualizar dirección
    history.replaceState(null, "", "#" + nombre);
}

// Eventos de los enlaces del menú
menuLinks.forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();

        const nombre = this.getAttribute("href").substring(1);

        mostrarPantalla(nombre);
    });
});

// Abrir pantalla inicial
const pantallaInicial = window.location.hash.substring(1);

mostrarPantalla(
    pantallas.includes(pantallaInicial)
        ? pantallaInicial
        : "inicio"
);


// ==========================================
// 8. PROTEGER TEXTO RECIBIDO DE SUPABASE
// ==========================================

function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}


// ==========================================
// 9. REPORTES FRIGOSENSE
// ==========================================

async function cargarReportes() {

    const selectorPeriodo = document.getElementById("reportPeriod");
    const mensaje = document.getElementById("reportMessage");
    const listaEventos = document.getElementById("reportEventsList");

    if (!selectorPeriodo || !mensaje || !listaEventos) return;

    const periodo = Number(selectorPeriodo.value);

    mensaje.textContent = "Consultando información de Supabase...";

    const fechaInicio = new Date();
    fechaInicio.setHours(0, 0, 0, 0);
    fechaInicio.setDate(fechaInicio.getDate() - (periodo - 1));

    const fechaFin = new Date();

    try {

        // Consultar mediciones
        const { data: mediciones, error: errorMediciones } =
            await supabaseClient
                .from("mediciones")
                .select("temperatura, humedad, fecha_hora")
                .eq("dispositivo_id", DISPOSITIVO_ID)
                .gte("fecha_hora", fechaInicio.toISOString())
                .lte("fecha_hora", fechaFin.toISOString())
                .order("fecha_hora", { ascending: false });

        if (errorMediciones) throw errorMediciones;

        // Consultar eventos
        const { data: eventos, error: errorEventos } =
            await supabaseClient
                .from("eventos")
                .select("tipo, descripcion, fecha_hora")
                .eq("dispositivo_id", DISPOSITIVO_ID)
                .gte("fecha_hora", fechaInicio.toISOString())
                .lte("fecha_hora", fechaFin.toISOString())
                .order("fecha_hora", { ascending: false });

        if (errorEventos) throw errorEventos;

        // Calcular estadísticas
        const temperaturas = mediciones
            .map(m => Number(m.temperatura))
            .filter(Number.isFinite);

        const humedades = mediciones
            .map(m => Number(m.humedad))
            .filter(Number.isFinite);

        function promedio(valores) {
            if (!valores.length) return "--";

            return (
                valores.reduce((total, valor) => total + valor, 0) /
                valores.length
            ).toFixed(1);
        }

        function minimo(valores) {
            return valores.length
                ? Math.min(...valores).toFixed(1)
                : "--";
        }

        function maximo(valores) {
            return valores.length
                ? Math.max(...valores).toFixed(1)
                : "--";
        }

        // Temperatura
        document.getElementById("reportTempAvg").textContent =
            promedio(temperaturas);

        document.getElementById("reportTempMin").textContent =
            minimo(temperaturas);

        document.getElementById("reportTempMax").textContent =
            maximo(temperaturas);

        // Humedad
        document.getElementById("reportHumidityAvg").textContent =
            promedio(humedades);

        document.getElementById("reportHumidityMin").textContent =
            minimo(humedades);

        document.getElementById("reportHumidityMax").textContent =
            maximo(humedades);

        // Contar alertas
        const alertas = eventos.filter(evento => {
            const texto =
                `${evento.tipo || ""} ${evento.descripcion || ""}`;

            return /alerta|alarma/i.test(texto);
        });

        document.getElementById("reportAlerts").textContent =
            alertas.length;

        document.getElementById("reportTotal").textContent =
            mediciones.length;

        // Mostrar eventos
        if (!eventos.length) {

            listaEventos.innerHTML =
                '<p class="report-empty">No hay eventos registrados en este período.</p>';

        } else {

            listaEventos.innerHTML = eventos.map(evento => {

                const fechaTexto = new Date(evento.fecha_hora)
                    .toLocaleString("es-PE", {
                        dateStyle: "short",
                        timeStyle: "short"
                    });

                const tipo = String(evento.tipo || "Evento");
                const descripcion =
                    String(evento.descripcion || "Sin descripción");

                return `
                    <div class="report-event-row">
                        <div>
                            <strong>${escaparHTML(tipo)}</strong>
                            <br>
                            <small>${escaparHTML(descripcion)}</small>
                        </div>
                        <small>${escaparHTML(fechaTexto)}</small>
                    </div>
                `;

            }).join("");
        }

        if (!mediciones.length && !eventos.length) {

            mensaje.textContent =
                "Todavía no hay mediciones ni eventos registrados en este período.";

        } else {

            mensaje.textContent =
                `Reporte actualizado. Se encontraron ${mediciones.length} mediciones y ${eventos.length} eventos.`;
        }

    } catch (error) {

        console.error("Error al cargar reportes:", error);

        mensaje.textContent =
            "No se pudieron cargar los reportes. Revisa la conexión y los permisos de Supabase.";
    }
}


// ==========================================
// 10. CONFIGURACIÓN FRIGOSENSE
// ==========================================

// ==========================================
// 10. CONFIGURACIÓN FRIGOSENSE - SUPABASE
// ==========================================

async function cargarConfiguracion() {

    const mensaje = document.getElementById("settingsMessage");

    try {

        if (mensaje) {
            mensaje.textContent = "Consultando configuración...";
        }

        const { data, error } = await supabaseClient
            .from("configuracion_dispositivo")
            .select("*")
            .eq("dispositivo_id", DISPOSITIVO_ID)
            .maybeSingle();

        if (error) throw error;

        // Si todavía no existe una configuración guardada,
        // utilizar los valores iniciales del HTML.
        if (!data) {

            document.getElementById("tempMin").value = 2;
            document.getElementById("tempMax").value = 8;

            document.getElementById("humidityMin").value = 40;
            document.getElementById("humidityMax").value = 70;

            document.getElementById("tempAlerts").checked = true;
            document.getElementById("humidityAlerts").checked = true;
            document.getElementById("doorAlerts").checked = true;
            document.getElementById("connectionAlerts").checked = true;

            if (mensaje) {
                mensaje.textContent =
                    "No hay configuración guardada. Puedes establecerla.";
            }

            return;
        }

        // Mostrar los valores recuperados de Supabase
        document.getElementById("tempMin").value = data.temp_min;
        document.getElementById("tempMax").value = data.temp_max;

        document.getElementById("humidityMin").value =
            data.humidity_min;

        document.getElementById("humidityMax").value =
            data.humidity_max;

        document.getElementById("tempAlerts").checked =
            data.temp_alerts;

        document.getElementById("humidityAlerts").checked =
            data.humidity_alerts;

        document.getElementById("doorAlerts").checked =
            data.door_alerts;

        document.getElementById("connectionAlerts").checked =
            data.connection_alerts;

        if (mensaje) {
            mensaje.textContent =
                "Configuración cargada desde Supabase.";
        }

    } catch (error) {

        console.error("Error al cargar configuración:", error);

        if (mensaje) {
            mensaje.textContent =
                "No se pudo consultar la configuración de Supabase.";
        }
    }
}


async function guardarConfiguracion() {

    const tempMinInput = document.getElementById("tempMin");
    const tempMaxInput = document.getElementById("tempMax");

    const humidityMinInput =
        document.getElementById("humidityMin");

    const humidityMaxInput =
        document.getElementById("humidityMax");

    const mensaje = document.getElementById("settingsMessage");

    const tempMin = Number(tempMinInput.value);
    const tempMax = Number(tempMaxInput.value);

    const humidityMin = Number(humidityMinInput.value);
    const humidityMax = Number(humidityMaxInput.value);

    // Validar campos vacíos
    if (
        tempMinInput.value === "" ||
        tempMaxInput.value === "" ||
        humidityMinInput.value === "" ||
        humidityMaxInput.value === ""
    ) {
        mensaje.textContent = "Completa todos los límites.";
        return;
    }

    // Validar temperatura
    if (
        !Number.isFinite(tempMin) ||
        !Number.isFinite(tempMax) ||
        tempMin >= tempMax
    ) {
        mensaje.textContent =
            "La temperatura mínima debe ser menor que la máxima.";
        return;
    }

    // Validar humedad
    if (
        !Number.isFinite(humidityMin) ||
        !Number.isFinite(humidityMax) ||
        humidityMin < 0 ||
        humidityMax > 100 ||
        humidityMin >= humidityMax
    ) {
        mensaje.textContent =
            "Revisa los límites de humedad (0 a 100 %).";
        return;
    }

    const configuracion = {

        dispositivo_id: DISPOSITIVO_ID,

        temp_min: tempMin,
        temp_max: tempMax,

        humidity_min: humidityMin,
        humidity_max: humidityMax,

        temp_alerts:
            document.getElementById("tempAlerts").checked,

        humidity_alerts:
            document.getElementById("humidityAlerts").checked,

        door_alerts:
            document.getElementById("doorAlerts").checked,

        connection_alerts:
            document.getElementById("connectionAlerts").checked,

        actualizado_en: new Date().toISOString()
    };

    try {

        mensaje.textContent = "Guardando en Supabase...";

        const boton = document.getElementById("saveSettings");
        boton.disabled = true;

        const { error } = await supabaseClient
            .from("configuracion_dispositivo")
            .upsert(configuracion, {
                onConflict: "dispositivo_id"
            });

        if (error) throw error;

        mensaje.textContent =
            "Configuración guardada correctamente en Supabase.";

        console.log("Configuración guardada:", configuracion);

    } catch (error) {

        console.error("Error al guardar configuración:", error);

        mensaje.textContent =
            "Error al guardar. Revisa las políticas de Supabase.";

    } finally {

        const boton = document.getElementById("saveSettings");

        if (boton) {
            boton.disabled = false;
        }
    }
}
// ==========================================
// VERIFICAR CONFIGURACIÓN EN SUPABASE
// ==========================================

async function verificarConfiguracion() {

    const { data, error } = await supabaseClient
        .from("configuracion_dispositivo")
        .select("*")
        .eq("dispositivo_id", DISPOSITIVO_ID)
        .maybeSingle();

    if (error) {
        console.error("ERROR AL CONSULTAR CONFIGURACIÓN:", error);
        return;
    }

    console.log("CONFIGURACIÓN GUARDADA EN SUPABASE:", data);
}
// ==========================================
// 11. HISTORIAL FRIGOSENSE
// ==========================================

function escaparHistorial(texto) {
    return escaparHTML(texto);
}


async function cargarHistorial() {

    const selectorPeriodo = document.getElementById("historyPeriod");
    const selectorTipo = document.getElementById("historyType");

    const lista = document.getElementById("historyList");
    const mensaje = document.getElementById("historyMessage");

    if (!selectorPeriodo || !selectorTipo || !lista || !mensaje) return;

    const periodo = Number(selectorPeriodo.value);
    const tipoSeleccionado = selectorTipo.value;

    mensaje.textContent = "Consultando registros de Supabase...";

    const fechaInicio = new Date();
    fechaInicio.setHours(0, 0, 0, 0);
    fechaInicio.setDate(fechaInicio.getDate() - (periodo - 1));

    const fechaFin = new Date();

    try {

        // Consultar mediciones
        const { data: mediciones, error: errorMediciones } =
            await supabaseClient
                .from("mediciones")
                .select("temperatura, humedad, fecha_hora")
                .eq("dispositivo_id", DISPOSITIVO_ID)
                .gte("fecha_hora", fechaInicio.toISOString())
                .lte("fecha_hora", fechaFin.toISOString())
                .order("fecha_hora", { ascending: false });

        if (errorMediciones) throw errorMediciones;

        // Consultar eventos
        const { data: eventos, error: errorEventos } =
            await supabaseClient
                .from("eventos")
                .select("tipo, descripcion, fecha_hora")
                .eq("dispositivo_id", DISPOSITIVO_ID)
                .gte("fecha_hora", fechaInicio.toISOString())
                .lte("fecha_hora", fechaFin.toISOString())
                .order("fecha_hora", { ascending: false });

        if (errorEventos) throw errorEventos;

        // Convertir mediciones
        const registrosMediciones = mediciones.map(m => ({
            categoria: "medicion",
            icono: "🌡️",
            titulo: "Medición ambiental",
            detalle:
                `Temperatura: ${m.temperatura} °C · Humedad: ${m.humedad} %`,
            fecha: m.fecha_hora
        }));

        // Convertir eventos
        const registrosEventos = eventos.map(e => {

            const tipo = String(e.tipo || "Evento");
            const descripcion = String(e.descripcion || "");

            const texto = `${tipo} ${descripcion}`.toLowerCase();

            let categoria = "evento";
            let icono = "📋";
            let titulo = tipo;

            if (/puerta|abierta|abierto|cerrada|cerrado/.test(texto)) {

                categoria = "puerta";
                icono = "🚪";
                titulo = "Evento de puerta";

            } else if (/alerta|alarma/.test(texto)) {

                categoria = "alerta";
                icono = "🔔";
                titulo = "Alerta del sistema";
            }

            return {
                categoria,
                icono,
                titulo,
                detalle: descripcion || tipo,
                fecha: e.fecha_hora
            };
        });

        // Unir y ordenar
        const todosLosRegistros = [
            ...registrosMediciones,
            ...registrosEventos
        ].sort(
            (a, b) => new Date(b.fecha) - new Date(a.fecha)
        );

        // Aplicar filtro
        const registrosFiltrados =
            tipoSeleccionado === "todos"
                ? todosLosRegistros
                : todosLosRegistros.filter(
                    registro => registro.categoria === tipoSeleccionado
                );

        // Resumen
        document.getElementById("historyTotal").textContent =
            registrosFiltrados.length;

        document.getElementById("historyMeasurements").textContent =
            registrosFiltrados.filter(
                registro => registro.categoria === "medicion"
            ).length;

        document.getElementById("historyEvents").textContent =
            registrosFiltrados.filter(
                registro => registro.categoria !== "medicion"
            ).length;

        // Mostrar registros
        if (!registrosFiltrados.length) {

            lista.innerHTML =
                '<p class="history-empty">No hay registros para este período o filtro.</p>';

        } else {

            lista.innerHTML = registrosFiltrados.map(registro => {

                const fechaTexto = new Date(registro.fecha)
                    .toLocaleString("es-PE", {
                        dateStyle: "short",
                        timeStyle: "short"
                    });

                return `
                    <div class="history-row">

                        <div class="history-icon">
                            ${registro.icono}
                        </div>

                        <div class="history-info">
                            <strong>${escaparHistorial(registro.titulo)}</strong>
                            <p>${escaparHistorial(registro.detalle)}</p>
                        </div>

                        <div class="history-date">
                            ${escaparHistorial(fechaTexto)}
                        </div>

                    </div>
                `;

            }).join("");
        }

        mensaje.textContent =
            `Se encontraron ${registrosFiltrados.length} registros en el período seleccionado.`;

    } catch (error) {

        console.error("Error al cargar el historial:", error);

        lista.innerHTML =
            '<p class="history-empty">No se pudo cargar el historial.</p>';

        mensaje.textContent =
            "Revisa la conexión y los permisos de lectura de Supabase.";
    }
}


// ==========================================
// 12. INICIAR EVENTOS Y FUNCIONES
// ==========================================

// Reportes
const reportPeriod = document.getElementById("reportPeriod");

if (reportPeriod) {
    reportPeriod.addEventListener("change", cargarReportes);
}

const printReport = document.getElementById("printReport");

if (printReport) {
    printReport.addEventListener("click", () => window.print());
}

// Configuración
const saveSettings = document.getElementById("saveSettings");

if (saveSettings) {
    saveSettings.addEventListener("click", guardarConfiguracion);
}

// Historial
const historyPeriod = document.getElementById("historyPeriod");
const historyType = document.getElementById("historyType");
const printHistory = document.getElementById("printHistory");

if (historyPeriod) {
    historyPeriod.addEventListener("change", cargarHistorial);
}

if (historyType) {
    historyType.addEventListener("change", cargarHistorial);
}

if (printHistory) {
    printHistory.addEventListener("click", () => window.print());
}

// Cargar datos iniciales
cargarConfiguracion();
cargarReportes();
cargarHistorial();
verificarConfiguracion();


// ==========================================
// 13. INICIAR FRIGOSENSE
// ==========================================

async function initFrigoSense() {

    createChart();

    console.log("FRIGOSENSE iniciado.");

    await loadMeasurements();

    // Consultar nuevas mediciones cada 15 segundos
    setInterval(loadMeasurements, 15000);
}

initFrigoSense();
// ==========================================
// FRIGOSENSE - MENÚ PARA CELULARES
// ==========================================

const mobileMenuButton =
    document.getElementById("mobileMenuButton");

const sidebar =
    document.querySelector(".sidebar");

// CERRAR MENÚ

function cerrarMenuMovil() {

    if (!sidebar || !mobileMenuButton) return;

    sidebar.classList.remove("sidebar-open");

    mobileMenuButton.setAttribute(
        "aria-expanded",
        "false"
    );

    mobileMenuButton.setAttribute(
        "aria-label",
        "Abrir menú"
    );

    mobileMenuButton.textContent = "☰";
}

// ABRIR Y CERRAR MENÚ

if (mobileMenuButton && sidebar) {

    mobileMenuButton.addEventListener("click", () => {

        const abierto =
            sidebar.classList.toggle("sidebar-open");

        mobileMenuButton.setAttribute(
            "aria-expanded",
            String(abierto)
        );

        mobileMenuButton.setAttribute(
            "aria-label",
            abierto ? "Cerrar menú" : "Abrir menú"
        );

        mobileMenuButton.textContent =
            abierto ? "✕" : "☰";
    });

    // CERRAR AL SELECCIONAR UNA OPCIÓN

    menuLinks.forEach(link => {

        link.addEventListener("click", cerrarMenuMovil);

    });

    // CERRAR AL TOCAR FUERA DEL MENÚ

    document.addEventListener("click", event => {

        if (
            window.innerWidth <= 760 &&
            sidebar.classList.contains("sidebar-open") &&
            !sidebar.contains(event.target) &&
            !mobileMenuButton.contains(event.target)
        ) {
            cerrarMenuMovil();
        }

    });

    // RESTAURAR AL CAMBIAR EL TAMAÑO

    window.addEventListener("resize", () => {

        if (window.innerWidth > 760) {
            cerrarMenuMovil();
        }

    });

}

// ==========================================
// 14. SISTEMA DE ALARMA SONORA FRIGOSENSE
// ==========================================

let audioContext = null;
let alarmaActiva = false;
let alarmaSilenciada = false;
let intervaloAlarma = null;
let sonidoHabilitado = false;


// Crear panel visual de alerta - DISEÑO ADMINISTRATIVO
function crearPanelAlarma() {

    if (document.getElementById("frigoAlarmPanel")) return;

    const panel = document.createElement("div");

    panel.id = "frigoAlarmPanel";
    panel.className = "frigo-alarm-panel";
    panel.setAttribute("role", "alert");
    panel.setAttribute("aria-live", "assertive");

    panel.innerHTML = `
        <div class="frigo-alert-header">

            <div class="frigo-alert-icon">
                <i data-lucide="alert-triangle"></i>
            </div>

            <div class="frigo-alert-heading">
                <span class="frigo-alert-label">ALERTA DEL SISTEMA</span>
                <h3>Temperatura fuera de rango</h3>
            </div>

            <span class="frigo-alert-badge">CRÍTICA</span>

        </div>

        <div class="frigo-alert-content">

            <p id="frigoAlarmMessage">
                La temperatura se encuentra fuera de los límites configurados.
            </p>

            <div class="frigo-alert-notice">
                <i data-lucide="info"></i>
                <span>Verifique las condiciones de refrigeración.</span>
            </div>

        </div>

        <div class="frigo-alert-actions">

            <button
                id="frigoEnableSound"
                class="frigo-alert-button frigo-button-primary"
                type="button">

                <i data-lucide="volume-2"></i>
                Activar sonido

            </button>

            <button
                id="frigoMuteSound"
                class="frigo-alert-button frigo-button-secondary"
                type="button">

                <i data-lucide="volume-x"></i>
                Silenciar

            </button>

        </div>
    `;

    document.body.appendChild(panel);

    if (window.lucide) {
        window.lucide.createIcons({ root: panel });
    }

    document.getElementById("frigoEnableSound")
        .addEventListener("click", activarSonidoFrigo);

    document.getElementById("frigoMuteSound")
        .addEventListener("click", silenciarAlarma);
}


// Activar audio después de una interacción del usuario
async function activarSonidoFrigo() {

    try {

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            alert("Este navegador no permite reproducir la alarma.");
            return;
        }

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            await audioContext.resume();
        }

        sonidoHabilitado = true;
        alarmaSilenciada = false;

        reproducirSonidoAlarma();

        console.log("Sonido de FrigoSense activado.");

    } catch (error) {

        console.error("No se pudo activar el sonido:", error);

    }
}


// Generar sonido de alerta
function reproducirSonidoAlarma() {

    if (!audioContext || !sonidoHabilitado) return;

    if (audioContext.state !== "running") return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(
        0.0001,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.25,
        audioContext.currentTime + 0.05
    );

    gain.gain.exponentialRampToValueAtTime(
        0.0001,
        audioContext.currentTime + 0.4
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.4);
}


// Iniciar alarma
function iniciarAlarma() {

    crearPanelAlarma();

    const panel = document.getElementById("frigoAlarmPanel");

    panel.style.display = "block";

    alarmaActiva = true;

    if (sonidoHabilitado && !alarmaSilenciada) {

        if (!intervaloAlarma) {

            reproducirSonidoAlarma();

            intervaloAlarma = setInterval(() => {

                reproducirSonidoAlarma();

            }, 1000);
        }
    }
}


// Silenciar alarma
function silenciarAlarma() {

    alarmaSilenciada = true;

    if (intervaloAlarma) {
        clearInterval(intervaloAlarma);
        intervaloAlarma = null;
    }

    console.log("Alarma silenciada.");
}


// Detener alarma cuando la temperatura vuelve al rango
function detenerAlarma() {

    alarmaActiva = false;
    alarmaSilenciada = false;

    if (intervaloAlarma) {
        clearInterval(intervaloAlarma);
        intervaloAlarma = null;
    }

    const panel = document.getElementById("frigoAlarmPanel");

    if (panel) {
        panel.style.display = "none";
    }

    console.log("Temperatura normal. Alarma detenida.");
}


// Comprobar temperatura actual y límites configurados
function verificarAlertaTemperatura(temperatura) {

    const activarAlertas =
        document.getElementById("tempAlerts");

    const minimoInput =
        document.getElementById("tempMin");

    const maximoInput =
        document.getElementById("tempMax");

    if (
        !activarAlertas ||
        !minimoInput ||
        !maximoInput
    ) return;

    if (!activarAlertas.checked) {
        detenerAlarma();
        return;
    }

    const minimo = Number(minimoInput.value);
    const maximo = Number(maximoInput.value);
    const actual = Number(temperatura);

    if (
        !Number.isFinite(actual) ||
        !Number.isFinite(minimo) ||
        !Number.isFinite(maximo)
    ) return;

    const panel = document.getElementById("frigoAlarmPanel");

    const mensaje = document.getElementById("frigoAlarmMessage");

    if (actual < minimo || actual > maximo) {

        let texto = "";

        if (actual > maximo) {
            texto =
                `Temperatura elevada: ${actual.toFixed(1)} °C. Máximo permitido: ${maximo} °C.`;
        } else {
            texto =
                `Temperatura baja: ${actual.toFixed(1)} °C. Mínimo permitido: ${minimo} °C.`;
        }

        iniciarAlarma();

        if (mensaje) {
            mensaje.textContent = texto;
        }

    } else {

        detenerAlarma();

    }
}

console.log("Sistema de alarma FrigoSense preparado.");


// ==========================================
// LOGIN FRIGOSENSE - SUPABASE AUTH
// ==========================================

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        const loginButton = loginForm.querySelector('button[type="submit"]');

        loginMessage.textContent = "Verificando acceso...";
        loginButton.disabled = true;

        try {
            const { data, error } =
                await supabaseClient.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) throw error;

            document.getElementById("loginScreen").style.display = "none";
            document.querySelector(".dashboard").style.display = "flex";

            loginMessage.textContent = "";

            console.log("Sesión iniciada:", data.user.email);

        } catch (error) {
            console.error("Error de login:", error.message);
            loginMessage.textContent = "Correo o contraseña incorrectos.";
        } finally {
            loginButton.disabled = false;
        }
    });
}


/* =====================================
   CERRAR SESIÓN - FRIGOSENSE
===================================== */

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", async () => {

        logoutButton.disabled = true;

        try {

            // Cerrar sesión en Supabase
            const { error } = await supabaseClient.auth.signOut();

            if (error) throw error;

            // Obtener pantallas
            const dashboard = document.querySelector(".dashboard");
            const loginScreen = document.getElementById("loginScreen");

            // Ocultar panel principal
            if (dashboard) {
                dashboard.style.display = "none";
            }

            // Mostrar pantalla de Login
            if (loginScreen) {
                loginScreen.style.display = "flex";
            }

            // Limpiar formulario
            if (loginForm) {
                loginForm.reset();
            }

            // Limpiar mensaje
            if (loginMessage) {
                loginMessage.textContent = "";
            }

            // Regresar a Inicio
            mostrarPantalla("inicio");

            // Quitar menú móvil abierto
            cerrarMenuMovil();

            // Limpiar dirección
            history.replaceState(null, "", window.location.pathname);

            console.log("Sesión cerrada correctamente.");

        } catch (error) {

            console.error("Error al cerrar sesión:", error);

            alert("No se pudo cerrar la sesión. Inténtalo nuevamente.");

        } finally {

            logoutButton.disabled = false;

        }

    });

}
