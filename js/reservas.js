/* =============================================
           HAMBURGER MENU
           ============================================= */
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('nav-links');
hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('open');
    hamburger.classList.toggle('active');
});

/* =============================================
   ESTADO GLOBAL DE LA RESERVA
   ============================================= */
const state = {
    service: null,
    price: null,
    date: null,          // objeto Date
    dateStr: null,       // string legible
    time: null,
    // Turnos ya ocupados: clave = "YYYY-MM-DD", valor = array de strings de hora
    bookedSlots: {}
};

// Horarios disponibles base (lunes a sábado)
const BASE_SLOTS = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30'
];

/* =============================================
   CALENDARIO
   ============================================= */
const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
const DAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];

let calView = { year: new Date().getFullYear(), month: new Date().getMonth() };

function renderCalendar() {
    const { year, month } = calView;
    document.getElementById('calendar-month-label').textContent =
        `${MONTHS[month]} ${year}`;

    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';

    // Encabezado días
    DAYS.forEach(d => {
        const el = document.createElement('div');
        el.className = 'calendar-day-label';
        el.textContent = d;
        grid.appendChild(el);
    });

    const firstDay = new Date(year, month, 1).getDay(); // 0=Dom
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Celdas vacías antes del primer día
    for (let i = 0; i < firstDay; i++) {
        const el = document.createElement('div');
        el.className = 'calendar-day empty';
        grid.appendChild(el);
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d);
        const el = document.createElement('div');
        el.className = 'calendar-day';
        el.textContent = d;

        const isToday = date.getTime() === today.getTime();
        const isPast = date < today;
        const isSunday = date.getDay() === 0; // cerrado domingos

        if (isToday) el.classList.add('today');
        if (isPast || isSunday) {
            el.classList.add('disabled');
        } else {
            // Verificar si es el día seleccionado
            if (state.date &&
                state.date.getFullYear() === year &&
                state.date.getMonth() === month &&
                state.date.getDate() === d) {
                el.classList.add('selected');
            }

            el.addEventListener('click', () => selectDate(date));
        }

        grid.appendChild(el);
    }
}

document.getElementById('prev-month').addEventListener('click', () => {
    const now = new Date();
    if (calView.year === now.getFullYear() && calView.month === now.getMonth()) return;
    calView.month--;
    if (calView.month < 0) { calView.month = 11; calView.year--; }
    renderCalendar();
});

document.getElementById('next-month').addEventListener('click', () => {
    calView.month++;
    if (calView.month > 11) { calView.month = 0; calView.year++; }
    renderCalendar();
});

function selectDate(date) {
    state.date = date;
    state.time = null; // resetear hora al cambiar día

    // Formato legible
    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    state.dateStr = `${dayNames[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;

    renderCalendar();
    renderTimeSlots();
    updateSummary();
    updateConfirmBtn();
    updateStepper();
}

/* =============================================
   HORARIOS
   ============================================= */
function getDateKey(date) {
    // "YYYY-MM-DD"
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function renderTimeSlots() {
    const container = document.getElementById('time-slots-container');
    if (!state.date) {
        container.innerHTML = '<p class="no-date-msg">Primero seleccioná una fecha.</p>';
        return;
    }

    const key = getDateKey(state.date);
    const booked = state.bookedSlots[key] || [];

    const grid = document.createElement('div');
    grid.className = 'time-slots';

    BASE_SLOTS.forEach(slot => {
        const el = document.createElement('div');
        el.className = 'time-slot';
        el.textContent = slot;

        if (booked.includes(slot)) {
            el.classList.add('taken');
            el.title = 'Turno ocupado';
        } else {
            if (state.time === slot) el.classList.add('selected');
            el.addEventListener('click', () => selectTime(slot));
        }

        grid.appendChild(el);
    });

    container.innerHTML = '';
    container.appendChild(grid);
}

function selectTime(slot) {
    state.time = slot;
    renderTimeSlots(); // re-render para marcar seleccionado
    updateSummary();
    updateConfirmBtn();
    updateStepper();
}

/* =============================================
   SERVICIOS
   ============================================= */
document.querySelectorAll('.service-option').forEach(opt => {
    opt.addEventListener('click', () => {
        document.querySelectorAll('.service-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        state.service = opt.dataset.service;
        state.price = opt.dataset.price;
        updateSummary();
        updateConfirmBtn();
        updateStepper();
    });
});

/* =============================================
   RESUMEN
   ============================================= */
function updateSummary() {
    const setVal = (id, val, isEmpty) => {
        const el = document.getElementById(id);
        el.textContent = val;
        el.className = `summary-val${isEmpty ? ' empty' : ''}${id === 'sum-price' ? ' gold' : ''}`;
    };

    setVal('sum-service', state.service || 'Sin seleccionar', !state.service);
    setVal('sum-price', state.price || '—', !state.price);
    setVal('sum-date', state.dateStr || 'Sin seleccionar', !state.dateStr);
    setVal('sum-time', state.time || 'Sin seleccionar', !state.time);
}

/* =============================================
   STEPPER
   ============================================= */
function updateStepper() {
    const steps = [
        { id: 1, done: !!state.service },
        { id: 2, done: !!state.date },
        { id: 3, done: !!state.time },
        { id: 4, done: false }
    ];

    steps.forEach((s, i) => {
        const stepEl = document.getElementById(`step-${s.id}`);
        const numEl = document.getElementById(`snum-${s.id}`);
        stepEl.classList.remove('active', 'done');

        if (s.done) {
            stepEl.classList.add('done');
            numEl.textContent = '✓';
        } else if (
            (i === 0) ||
            (i === 1 && steps[0].done) ||
            (i === 2 && steps[1].done) ||
            (i === 3 && steps[2].done)
        ) {
            stepEl.classList.add('active');
            numEl.textContent = s.id;
        } else {
            numEl.textContent = s.id;
        }
    });
}

/* =============================================
   BOTÓN CONFIRMAR
   ============================================= */
function updateConfirmBtn() {
    const btn = document.getElementById('btn-confirm');
    const clientName = document.getElementById('client-name').value.trim();
    const allOk = state.service && state.date && state.time && clientName;
    btn.disabled = !allOk;
}

// Escuchar cambios en el nombre del cliente
document.getElementById('client-name').addEventListener('input', updateConfirmBtn);

/* =============================================
   CONFIRMAR RESERVA
   ============================================= */
document.getElementById('btn-confirm').addEventListener('click', () => {
    const clientName = document.getElementById('client-name').value.trim();
    const clientPhone = document.getElementById('client-phone').value.trim();

    if (!clientName) return;

    // Marcar el turno como ocupado
    const key = getDateKey(state.date);
    if (!state.bookedSlots[key]) state.bookedSlots[key] = [];
    state.bookedSlots[key].push(state.time);

    // Llenar el modal
    document.getElementById('modal-name').textContent = clientName;
    document.getElementById('modal-service').textContent = state.service;
    document.getElementById('modal-date').textContent = state.dateStr;
    document.getElementById('modal-time').textContent = state.time;
    document.getElementById('modal-price').textContent = state.price;

    // Mostrar modal
    document.getElementById('modal').classList.add('visible');
});

/* =============================================
   CERRAR MODAL Y RESETEAR
   ============================================= */
document.getElementById('modal-close').addEventListener('click', () => {
    document.getElementById('modal').classList.remove('visible');

    // Resetear estado (excepto bookedSlots para mantener el turno tomado)
    state.service = null;
    state.price = null;
    state.date = null;
    state.dateStr = null;
    state.time = null;

    // Resetear UI
    document.querySelectorAll('.service-option').forEach(o => o.classList.remove('selected'));
    document.getElementById('client-name').value = '';
    document.getElementById('client-phone').value = '';
    document.getElementById('time-slots-container').innerHTML = '<p class="no-date-msg">Primero seleccioná una fecha.</p>';

    updateSummary();
    updateConfirmBtn();
    updateStepper();
    renderCalendar();
});

/* =============================================
   INICIALIZAR
   ============================================= */
renderCalendar();
updateStepper();