export const ICON = {
  salon: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  barber: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  spa: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  fitness: '<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>',
  immigration: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
  clinic: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/>',
  pet: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
  other: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'
};

export const icon = (k, sz = 28) =>
  `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ICON.other}</svg>`;

export const FEATS = ['bundles', 'packages', 'loyalty', 'gifts', 'gallery', 'waitlist', 'deposit'];
export const TEAMC = ['#ff5a3c', '#138a92', '#e3a008', '#7b3f8c', '#d6336c', '#2f8f5b', '#c2410c', '#3d6fd6'];
export const SWATCH = ['#9b6b4a', '#a86464', '#c9a875', '#4f685d', '#2c2623', '#1f4e8c', '#d6336c', '#ff5a3c'];

export const THEMES = {
  editorial: { en: 'Warm Editorial', es: 'Editorial Cálido', color: '#9b6b4a', sw: ['#faf7f2', '#f2ebe1', '#9b6b4a', '#1e1916'] },
  rose: { en: 'Soft Rose', es: 'Rosa Suave', color: '#a86464', sw: ['#fcf8f7', '#f5e9e6', '#a86464', '#24191a'] },
  midnight: { en: 'Midnight Spa', es: 'Spa Nocturno', color: '#c9a875', sw: ['#12100f', '#211d1a', '#c9a875', '#f4eee6'] }
};

export const CLIENT_TAG_PRESETS = {
  en: ['VIP', 'Sensitive skin', 'Prefers mornings', 'Late cancel risk'],
  es: ['VIP', 'Piel sensible', 'Prefiere mañanas', 'Riesgo de ausencia']
};

export const INTAKE_FORMS = {
  salon: { q: { en: 'Any allergies, sensitivities, or recent treatments?', es: '¿Alergias, sensibilidad o tratamientos recientes?' }, tags: { en: ['None', 'Sensitive skin', 'Latex allergy', 'Color-treated'], es: ['Ninguna', 'Piel sensible', 'Alergia al látex', 'Cabello teñido'] }, waiver: { en: 'I confirm the info above is accurate and agree to the booking policy.', es: 'Confirmo que esta información es correcta y acepto la política de reservas.' } },
  barber: { q: { en: 'Preferred style or guard #?', es: '¿Estilo o # de máquina preferido?' }, tags: { en: ['#0 Skin fade', '#1 Taper', 'Scissor trim', 'Beard + lineup'], es: ['Fade #0', 'Taper #1', 'Tijera', 'Barba y perfilado'] }, waiver: { en: 'I confirm my service details and agree to the booking policy.', es: 'Confirmo los detalles de mi servicio y acepto la política de reservas.' } },
  spa: { q: { en: 'Preferred pressure & sensitivities?', es: '¿Presión preferida y sensibilidades?' }, tags: { en: ['Light', 'Medium', 'Deep', 'Pregnancy / Sensitive'], es: ['Suave', 'Media', 'Profunda', 'Embarazo / Sensible'] }, waiver: { en: 'I confirm I have no contraindications and agree to the booking policy.', es: 'Confirmo que no tengo contraindicaciones y acepto la política de reservas.' } },
  fitness: { q: { en: 'Primary goal & injury check?', es: '¿Objetivo principal y revisión de lesiones?' }, tags: { en: ['Strength', 'Fat loss', 'Mobility', 'Past injury'], es: ['Fuerza', 'Pérdida de peso', 'Movilidad', 'Lesión previa'] }, waiver: { en: 'I confirm I am medically cleared to train and agree to the booking policy.', es: 'Confirmo que estoy apto/a para entrenar y acepto la política de reservas.' } },
  immigration: { q: { en: 'Case type & readiness?', es: '¿Tipo de caso y documentos?' }, tags: { en: ['Family petition', 'Citizenship N-400', 'Work permit', 'Consultation only'], es: ['Petición familiar', 'Ciudadanía N-400', 'Permiso de trabajo', 'Solo consulta'] }, waiver: { en: 'I understand this consultation is confidential and agree to the booking policy.', es: 'Entiendo que esta consulta es confidencial y acepto la política de reservas.' } },
  clinic: { q: { en: 'Visit type & health flags?', es: '¿Tipo de visita y notas médicas?' }, tags: { en: ['New patient', 'Follow-up', 'Allergies / meds', 'No changes'], es: ['Paciente nuevo', 'Seguimiento', 'Alergias / medicinas', 'Sin cambios'] }, waiver: { en: 'I consent to treatment intake and agree to the booking policy.', es: 'Autorizo la evaluación clínica y acepto la política de reservas.' } },
  pet: { q: { en: 'Coat condition & vaccinations?', es: '¿Estado del pelaje y vacunas?' }, tags: { en: ['Vaccines current', 'Matted coat', 'Anxious pet', 'Senior pet'], es: ['Vacunas al día', 'Pelaje enredado', 'Mascota nerviosa', 'Mascota mayor'] }, waiver: { en: 'I confirm vaccinations are current and authorize grooming care.', es: 'Confirmo que las vacunas están al día y autorizo el cuidado.' } },
  other: { q: { en: 'Visit preferences?', es: '¿Preferencias para tu visita?' }, tags: { en: ['First-time client', 'Returning', 'Bringing documents', 'Quick check-in'], es: ['Primera vez', 'Cliente frecuente', 'Traigo documentos', 'Entrada rápida'] }, waiver: { en: 'I confirm my details are accurate and agree to the booking policy.', es: 'Confirmo que mis datos son correctos y acepto la política de reservas.' } }
};

export const INTAKE_PH = {
  salon: { en: 'Hair/nail goals, allergies, or inspo notes…', es: 'Estilo deseado, alergias o notas de referencia…' },
  barber: { en: 'Fade height, guard #, beard or lineup notes…', es: 'Tipo de fade, # de máquina o detalles de barba…' },
  spa: { en: 'Focus areas, pressure preference, or skin sensitivities…', es: 'Áreas de enfoque, presión preferida o sensibilidad…' },
  fitness: { en: 'Fitness goals, injuries, or equipment preferences…', es: 'Objetivos, lesiones o preferencias de entrenamiento…' },
  immigration: { en: 'Case type, form # (e.g. I-130, N-400), or documents bringing…', es: 'Tipo de caso, formulario (ej. I-130, N-400) o documentos…' },
  clinic: { en: 'Reason for visit, symptoms, or allergies…', es: 'Motivo de la consulta, síntomas o alergias…' },
  pet: { en: 'Pet name, breed, weight & temperament notes…', es: 'Nombre de mascota, raza, peso y temperamento…' },
  other: { en: 'Anything we should know before your appointment…', es: 'Algo que debamos saber antes de tu cita…' }
};

export const STARTER_FAQS = {
  salon: [
    { q: { en: 'How early should I arrive?', es: '¿Con cuánta anticipación debo llegar?' }, ans: { en: 'Please arrive 5–10 minutes early so we can review your look, allergies, or inspiration photos before we begin.', es: 'Llega 5 a 10 minutos antes para revisar tu estilo deseado, alergias o fotos de referencia antes de empezar.' } },
    { q: { en: 'What if I need to reschedule or cancel?', es: '¿Qué pasa si necesito reprogramar o cancelar?' }, ans: { en: 'You can reschedule or cancel free of charge before our policy window directly from My Wallet or by messaging us on WhatsApp.', es: 'Puedes reprogramar o cancelar sin costo antes del límite de nuestra política desde Mi Billetera o escribiéndonos por WhatsApp.' } },
    { q: { en: 'Do I need to remove old gel or acrylic before my visit?', es: '¿Debo quitarme el gel o acrílico anterior antes de mi cita?' }, ans: { en: 'No need—just let us know in the pre-visit notes so your stylist has enough time for safe removal.', es: 'No hace falta; solo indícalo en las notas previas para que tu estilista reserve el tiempo necesario para retirarlo con cuidado.' } }
  ],
  barber: [
    { q: { en: 'Should I wash my hair before my cut?', es: '¿Debo lavarme el cabello antes del corte?' }, ans: { en: 'Arriving with clean, product-free hair helps your barber deliver the sharpest fade and cleanest lines.', es: 'Venir con el cabello limpio y sin producto ayuda a tu barbero a lograr un degradado y perfilado más preciso.' } },
    { q: { en: 'Do you accept walk-ins?', es: '¿Aceptan clientes sin cita?' }, ans: { en: 'Booked appointments always get priority, so reserving online guarantees your chair with zero wait.', es: 'Las citas reservadas siempre tienen prioridad; reservar en línea te asegura tu silla sin esperar.' } },
    { q: { en: 'What if I am running a few minutes late?', es: '¿Qué pasa si llego unos minutos tarde?' }, ans: { en: 'Send us a quick WhatsApp message. We hold spots for 10 minutes before needing to adjust the service to stay on schedule.', es: 'Escríbenos rápido por WhatsApp. Guardamos tu espacio 10 minutos antes de tener que ajustar el servicio para respetar los horarios.' } }
  ],
  spa: [
    { q: { en: 'What should I wear to my treatment?', es: '¿Qué ropa debo llevar a mi sesión?' }, ans: { en: 'Wear comfortable, loose clothing. You will be properly draped for full privacy and comfort throughout your session.', es: 'Usa ropa cómoda y holgada. Durante toda la sesión contarás con privacidad y comodidad total.' } },
    { q: { en: 'Can I customize pressure or avoid certain areas?', es: '¿Puedo ajustar la presión o evitar ciertas zonas?' }, ans: { en: 'Yes! Share your preferences in the pre-visit notes and your therapist will tailor every minute of your session.', es: '¡Claro! Indícalo en las notas previas y tu terapeuta adaptará cada minuto de la sesión a tus necesidades.' } },
    { q: { en: 'How early should I check in?', es: '¿Con cuánta anticipación debo llegar?' }, ans: { en: 'Arrive 10 minutes early to unwind, sip water or tea, and settle in without rushing.', es: 'Llega 10 minutos antes para relajarte, tomar agua o té y comenzar tu sesión sin prisas.' } }
  ],
  fitness: [
    { q: { en: 'What should I bring to my session?', es: '¿Qué debo traer a mi entrenamiento?' }, ans: { en: 'Bring clean athletic shoes, a water bottle, and a towel. All training equipment is provided.', es: 'Trae calzado deportivo limpio, botella de agua y toalla. Nosotros proporcionamos todo el equipo.' } },
    { q: { en: 'Can beginners book 1-on-1 training?', es: '¿Pueden reservar principiantes?' }, ans: { en: 'Absolutely. Every program is scaled to your current fitness level, mobility, and goals.', es: 'Por supuesto. Cada programa se adapta a tu nivel actual, movilidad y objetivos.' } },
    { q: { en: 'How do prepaid session packages work?', es: '¿Cómo funcionan los paquetes prepagados?' }, ans: { en: 'Sessions stay saved to your mobile number and automatically deduct each time you book.', es: 'Tus sesiones quedan guardadas con tu número de celular y se descuentan automáticamente al reservar.' } }
  ],
  clinic: [
    { q: { en: 'What should I bring to my first visit?', es: '¿Qué debo traer a mi primera visita?' }, ans: { en: 'Please bring a photo ID, any relevant imaging or doctor notes, and wear comfortable clothing that allows easy movement.', es: 'Trae una identificación con foto, estudios o notas médicas relevantes y ropa cómoda que permita moverte con facilidad.' } },
    { q: { en: 'Do you provide receipts for insurance or HSA/FSA?', es: '¿Entregan recibos para seguro o HSA/FSA?' }, ans: { en: 'Yes, we provide itemized visit receipts you can submit to your insurance, HSA, or FSA plan.', es: 'Sí, entregamos recibos detallados que puedes presentar ante tu seguro o cuenta HSA/FSA.' } },
    { q: { en: 'How long is an initial evaluation?', es: '¿Cuánto dura una evaluación inicial?' }, ans: { en: 'Plan for 45–60 minutes so your provider can complete a thorough assessment and start your treatment plan.', es: 'Calcula de 45 a 60 minutos para que tu profesional haga una evaluación completa e inicie tu plan de atención.' } }
  ],
  pet: [
    { q: { en: 'Are vaccinations required for grooming?', es: '¿Se requieren vacunas al día?' }, ans: { en: 'Yes, current rabies and core vaccinations are required for the safety of every pet in our salon.', es: 'Sí, requerimos vacuna antirrábica y vacunas básicas al día para la seguridad de todas las mascotas.' } },
    { q: { en: 'How long will my pet be here?', es: '¿Cuánto tiempo estará mi mascota?' }, ans: { en: 'Most grooms take 60–120 minutes depending on breed and coat condition. We text you as soon as your pet is ready for pickup.', es: 'La mayoría de los servicios toman entre 60 y 120 minutos según la raza y el pelaje. Te avisamos por mensaje apenas esté lista.' } },
    { q: { en: 'Can you handle anxious or senior pets?', es: '¿Atienden mascotas nerviosas o mayores?' }, ans: { en: 'Yes—let us know in the pre-visit notes so we can schedule extra patience and quiet handling.', es: 'Sí, indícalo en las notas previas para darles tiempo extra y un trato tranquilo y paciente.' } }
  ],
  immigration: [
    { q: { en: 'What documents should I bring to my consultation?', es: '¿Qué documentos debo traer a mi consulta?' }, ans: { en: 'Bring your passport or ID, any USCIS notices or receipts, and prior applications if you have them. Photos on your phone also help.', es: 'Trae tu pasaporte o identificación, avisos o recibos de USCIS y solicitudes previas si las tienes. También sirven fotos en tu teléfono.' } },
    { q: { en: 'Are consultations confidential and bilingual?', es: '¿Las consultas son confidenciales y bilingües?' }, ans: { en: 'Yes. Every consultation is strictly confidential and available in English or Spanish.', es: 'Sí. Toda consulta es estrictamente confidencial y disponible en inglés o español.' } },
    { q: { en: 'Can a family member join my appointment?', es: '¿Puede acompañarme un familiar a la cita?' }, ans: { en: 'Yes, spouses or sponsoring family members are welcome to attend so we can review everything together.', es: 'Sí, tu cónyuge o familiar peticionario puede acompañarte para revisar todo juntos.' } }
  ],
  other: [
    { q: { en: 'How do I confirm or change my appointment?', es: '¿Cómo confirmo o cambio mi cita?' }, ans: { en: 'You will get a WhatsApp or text reminder before your visit, and you can reschedule anytime before our policy cutoff.', es: 'Recibirás un recordatorio por WhatsApp o mensaje de texto antes de tu visita y podrás reprogramar antes del límite de nuestra política.' } },
    { q: { en: 'Where do I park or check in?', es: '¿Dónde estaciono o me registro al llegar?' }, ans: { en: 'Tap Get directions in our Visit us section for exact map routing, and message us if you need any help arriving.', es: 'Toca Cómo llegar en la sección Visítanos para abrir el mapa exacto, y escríbenos si necesitas ayuda al llegar.' } },
    { q: { en: 'What payment methods do you accept?', es: '¿Qué métodos de pago aceptan?' }, ans: { en: 'We accept major cards, Tap to Pay, cash, and gift cards.', es: 'Aceptamos tarjetas principales, pago sin contacto, efectivo y tarjetas de regalo.' } }
  ]
};

export const BASE_CLIENTS = [
  ['María González', '(813) 555-0190', 'es'],
  ['Jessica Tran', '(813) 555-0117', 'en'],
  ['Yolanda Rivera', '(727) 555-0163', 'es'],
  ['Brittany Cole', '(813) 555-0148', 'en'],
  ['Daniela Pérez', '(813) 555-0182', 'es'],
  ['Ashley Moore', '(727) 555-0129', 'en'],
  ['Camila Ortiz', '(813) 555-0175', 'es']
];

export const SAMPLE_ADDR = '1234 S MacDill Ave, Tampa, FL 33629';
export const SAMPLE_PHONE = '(813) 555-0142';

const S = (id, cat, en, es, price, dur) => ({ id, cat, en, es, price, dur });
const EXTRA = (...a) => ({ ...S(...a), addon: true }); // an add-on: only offered next to a service of its category

export const PRESETS = {
  salon: {
    hours: { 0: [600, 960], 1: null, 2: [540, 1140], 3: [540, 1140], 4: [540, 1140], 5: [540, 1200], 6: [540, 1080] },
    en: 'Beauty salon', es: 'Salón de belleza',
    words: { en: ['stylist', 'stylists'], es: ['estilista', 'estilistas'] },
    sample: 'Bella Studio', color: '#9b6b4a',
    feat: ['bundles', 'packages', 'loyalty', 'gifts', 'gallery', 'waitlist', 'deposit'],
    cats: [{ id: 'nails', en: 'Nails', es: 'Uñas' }, { id: 'hair', en: 'Hair', es: 'Cabello' }, { id: 'lash', en: 'Lashes & brows', es: 'Pestañas y cejas' }],
    staff: [{ name: 'Ana', c: '#ff5a3c', does: ['nails'] }, { name: 'Carla', c: '#138a92', does: ['hair'] }, { name: 'Luz', c: '#e3a008', does: ['lash', 'nails'] }],
    svc: [
      S('gelmani', 'nails', 'Gel manicure', 'Manicure en gel', 40, 45), S('acrylic', 'nails', 'Acrylic full set', 'Set completo de acrílico', 65, 75),
      S('fill', 'nails', 'Acrylic fill', 'Relleno de acrílico', 45, 60), S('pedi', 'nails', 'Spa pedicure', 'Pedicure spa', 45, 50), EXTRA('art', 'nails', 'Nail art', 'Diseño de uñas', 10, 15),
      S('cut', 'hair', "Women's cut & style", 'Corte y peinado de dama', 55, 60), S('blowout', 'hair', 'Blowout', 'Blower y secado', 40, 45),
      S('color', 'hair', 'Full color', 'Tinte completo', 110, 120), S('balayage', 'hair', 'Balayage', 'Balayage', 185, 180), EXTRA('treat', 'hair', 'Deep conditioning', 'Tratamiento hidratante', 20, 15),
      S('lashset', 'lash', 'Classic lash set', 'Pestañas clásicas', 120, 90), S('lashfill', 'lash', 'Lash fill', 'Relleno de pestañas', 65, 60), S('brow', 'lash', 'Brow lamination', 'Laminado de cejas', 60, 45)
    ],
    bun: [{ en: 'Mani + Pedi', es: 'Mani + Pedi', items: ['gelmani', 'pedi'], off: 10 }, { en: 'Cut & color', es: 'Corte y color', items: ['cut', 'color'], off: 10 }, { en: 'Lash & brow', es: 'Pestañas y cejas', items: ['lashset', 'brow'], off: 12 }],
    pkgs: [{ en: 'Blowout club: 5 blowouts', es: 'Club de blower: 5 sesiones', svc: 'blowout', n: 5, price: 180 }, { en: '3 lash fills', es: '3 rellenos de pestañas', svc: 'lashfill', n: 3, price: 170 }, { en: '4 gel manicures', es: '4 manicures en gel', svc: 'gelmani', n: 4, price: 140 }],
    notes: ['Almond shape, medium length. Sensitive cuticles.', 'Color formula: 6N + 7G, 20 vol.', 'Prefiere citas temprano. Alergia al látex.', 'C curl, 11mm. Lash glue: sensitive formula.', '', 'Likes chrome finishes.', 'Viene con su hija los sábados.']
  },
  barber: {
    hours: { 0: [600, 900], 1: null, 2: [540, 1140], 3: [540, 1140], 4: [540, 1140], 5: [540, 1200], 6: [480, 1080] },
    en: 'Barbershop', es: 'Barbería',
    words: { en: ['barber', 'barbers'], es: ['barbero', 'barberos'] },
    sample: 'Sharp Line Barbers', color: '#c2410c',
    feat: ['bundles', 'loyalty', 'gifts', 'gallery', 'waitlist'],
    cats: [{ id: 'cuts', en: 'Haircuts', es: 'Cortes' }, { id: 'beard', en: 'Beard & shave', es: 'Barba y afeitado' }, { id: 'kids', en: 'Kids', es: 'Niños' }],
    staff: [{ name: 'Marco', c: '#c2410c', does: ['cuts', 'beard', 'kids'] }, { name: 'Diego', c: '#138a92', does: ['cuts', 'beard'] }, { name: 'Tony', c: '#3d6fd6', does: ['cuts', 'kids'] }],
    svc: [
      S('cut', 'cuts', 'Classic haircut', 'Corte clásico', 30, 30), S('fade', 'cuts', 'Skin fade', 'Degradado (fade)', 35, 45),
      S('lineup', 'cuts', 'Line-up', 'Perfilado', 15, 15), EXTRA('design', 'cuts', 'Hair design', 'Diseño en el cabello', 10, 15), EXTRA('trimadd', 'cuts', 'Beard trim', 'Arreglo de barba', 15, 15),
      S('beard', 'beard', 'Beard trim', 'Arreglo de barba', 20, 20), S('shave', 'beard', 'Hot towel shave', 'Afeitado con toalla caliente', 35, 35),
      S('kidcut', 'kids', 'Kids cut (under 12)', 'Corte de niño (menores de 12)', 20, 25)
    ],
    bun: [{ en: 'Fade & beard', es: 'Degradado y barba', items: ['fade', 'beard'], off: 10 }, { en: 'Father & son', es: 'Padre e hijo', items: ['cut', 'kidcut'], off: 10 }],
    pkgs: [{ en: '4 skin fades', es: '4 degradados', svc: 'fade', n: 4, price: 120 }],
    notes: ['#2 on the sides, scissors on top.', 'Prefiere la barba corta y definida.', 'Sensitive skin: no alcohol aftershave.', 'Comes every 2 weeks on Fridays.', '', 'Likes a low taper, keeps length on top.', 'Trae a sus dos hijos los sábados.']
  },
  spa: {
    hours: { 0: [600, 1080], 1: [600, 1200], 2: [600, 1200], 3: [600, 1200], 4: [600, 1200], 5: [600, 1200], 6: [540, 1200] },
    en: 'Spa & massage', es: 'Spa y masajes',
    words: { en: ['therapist', 'therapists'], es: ['terapeuta', 'terapeutas'] },
    sample: 'Calma Spa', color: '#7b3f8c',
    feat: ['bundles', 'packages', 'gifts', 'waitlist', 'deposit'],
    cats: [{ id: 'massage', en: 'Massage', es: 'Masajes' }, { id: 'facial', en: 'Facials', es: 'Faciales' }, { id: 'body', en: 'Body treatments', es: 'Tratamientos corporales' }],
    staff: [{ name: 'Sofía', c: '#7b3f8c', does: ['massage', 'body'] }, { name: 'Elena', c: '#138a92', does: ['facial', 'body'] }, { name: 'Mateo', c: '#2f8f5b', does: ['massage'] }],
    svc: [
      S('swedish', 'massage', 'Swedish massage', 'Masaje sueco', 90, 60), S('deep', 'massage', 'Deep tissue massage', 'Masaje de tejido profundo', 110, 60), S('stone', 'massage', 'Hot stone massage', 'Masaje con piedras calientes', 130, 75),
      S('classic', 'facial', 'Classic facial', 'Facial clásico', 85, 60), S('hydra', 'facial', 'Hydrating facial', 'Facial hidratante', 120, 75),
      S('scrub', 'body', 'Body scrub', 'Exfoliación corporal', 70, 45), S('wrap', 'body', 'Detox body wrap', 'Envoltura corporal detox', 95, 60)
    ],
    bun: [{ en: 'Massage & facial', es: 'Masaje y facial', items: ['swedish', 'classic'], off: 15 }, { en: 'Full body renew', es: 'Renovación corporal', items: ['scrub', 'wrap'], off: 10 }],
    pkgs: [{ en: '5 Swedish massages', es: '5 masajes suecos', svc: 'swedish', n: 5, price: 400 }, { en: '3 hydrating facials', es: '3 faciales hidratantes', svc: 'hydra', n: 3, price: 320 }],
    notes: ['Medium pressure. Avoid lower back.', 'Prefiere aceite sin aroma.', 'Embarazada, segundo trimestre: solo de lado.', 'Sensitive skin; use the gentle line.', '', 'Likes the room warm.', 'Regalo de cumpleaños de su esposo.']
  },
  fitness: {
    hours: { 0: [480, 720], 1: [360, 1200], 2: [360, 1200], 3: [360, 1200], 4: [360, 1200], 5: [360, 1200], 6: [420, 780] },
    en: 'Personal training', es: 'Entrenamiento personal',
    words: { en: ['trainer', 'trainers'], es: ['entrenador', 'entrenadores'] },
    sample: 'Core Lab Fitness', color: '#3d6fd6',
    feat: ['packages', 'waitlist'],
    cats: [{ id: 'pt', en: 'Training sessions', es: 'Sesiones de entrenamiento' }, { id: 'assess', en: 'Assessments', es: 'Evaluaciones' }, { id: 'nutrition', en: 'Nutrition', es: 'Nutrición' }],
    staff: [{ name: 'Jake', c: '#3d6fd6', does: ['pt', 'assess'] }, { name: 'Valeria', c: '#d6336c', does: ['pt', 'nutrition'] }, { name: 'Andre', c: '#e3a008', does: ['pt', 'assess'] }],
    svc: [
      S('pt60', 'pt', '1-on-1 session, 60 min', 'Sesión individual, 60 min', 75, 60), S('pt30', 'pt', '1-on-1 session, 30 min', 'Sesión individual, 30 min', 45, 30),
      S('partner', 'pt', 'Partner session', 'Sesión en pareja', 100, 60), S('stretch', 'pt', 'Mobility & stretch', 'Movilidad y estiramiento', 40, 30),
      S('assess', 'assess', 'Fitness assessment', 'Evaluación física', 60, 45), S('scan', 'assess', 'Body composition scan', 'Análisis de composición corporal', 30, 20), S('nutri', 'nutrition', 'Nutrition consult', 'Consulta de nutrición', 70, 45)
    ],
    bun: [{ en: 'Kickstart', es: 'Arranque', items: ['assess', 'pt60'], off: 15 }],
    pkgs: [{ en: '10 sessions, 60 min', es: '10 sesiones de 60 min', svc: 'pt60', n: 10, price: 650 }, { en: '5 sessions, 30 min', es: '5 sesiones de 30 min', svc: 'pt30', n: 5, price: 200 }],
    notes: ['Goal: first half marathon in March.', 'Lesión en la rodilla izquierda: evitar saltos.', 'Prefers early mornings before work.', 'Training for a wedding in June.', '', 'Vegetarian. Wants a meal plan.', 'Viene con su pareja los martes.']
  },
  clinic: {
    hours: { 0: null, 1: [480, 1080], 2: [480, 1080], 3: [480, 1080], 4: [480, 1080], 5: [480, 1080], 6: [540, 780] },
    en: 'Health clinic', es: 'Clínica de salud',
    words: { en: ['provider', 'providers'], es: ['profesional', 'profesionales'] },
    sample: 'Bayside Wellness', color: '#138a92',
    feat: ['packages', 'waitlist', 'deposit'],
    cats: [{ id: 'physio', en: 'Physical therapy', es: 'Fisioterapia' }, { id: 'chiro', en: 'Chiropractic', es: 'Quiropráctica' }, { id: 'acu', en: 'Acupuncture', es: 'Acupuntura' }],
    staff: [{ name: 'Dr. Rivera', c: '#138a92', does: ['chiro'] }, { name: 'Laura', c: '#2f8f5b', does: ['physio'] }, { name: 'Kenji', c: '#7b3f8c', does: ['acu', 'physio'] }],
    svc: [
      S('pteval', 'physio', 'Physical therapy evaluation', 'Evaluación de fisioterapia', 120, 60), S('ptfu', 'physio', 'Physical therapy follow-up', 'Seguimiento de fisioterapia', 85, 45),
      S('chirofirst', 'chiro', 'Chiropractic first visit', 'Primera visita de quiropráctica', 95, 45), S('adjust', 'chiro', 'Chiropractic adjustment', 'Ajuste quiropráctico', 60, 20),
      S('acu', 'acu', 'Acupuncture session', 'Sesión de acupuntura', 90, 60), S('cup', 'acu', 'Cupping', 'Ventosas', 50, 30)
    ],
    bun: [{ en: 'Adjustment & cupping', es: 'Ajuste y ventosas', items: ['adjust', 'cup'], off: 10 }],
    pkgs: [{ en: '6 PT follow-ups', es: '6 seguimientos de fisioterapia', svc: 'ptfu', n: 6, price: 450 }, { en: '5 adjustments', es: '5 ajustes', svc: 'adjust', n: 5, price: 260 }],
    notes: ['Post-op ACL, week 6. Surgeon clearance on file.', 'Dolor lumbar crónico. Trae su resonancia.', 'Prefers a female provider.', 'Desk job; neck and shoulder tension.', '', 'Needle-sensitive: start gentle.', 'Necesita factura para su seguro.']
  },
  pet: {
    hours: { 0: null, 1: [480, 1080], 2: [480, 1080], 3: [480, 1080], 4: [480, 1080], 5: [480, 1080], 6: [480, 960] },
    en: 'Pet grooming', es: 'Estética de mascotas',
    words: { en: ['groomer', 'groomers'], es: ['peluquero', 'peluqueros'] },
    sample: 'Happy Paws Grooming', color: '#d6336c',
    feat: ['bundles', 'loyalty', 'gifts', 'gallery', 'waitlist'],
    cats: [{ id: 'small', en: 'Small dogs', es: 'Perros pequeños' }, { id: 'large', en: 'Large dogs', es: 'Perros grandes' }, { id: 'cats', en: 'Cats', es: 'Gatos' }, { id: 'extras', en: 'Add-ons', es: 'Extras' }],
    staff: [{ name: 'Paula', c: '#d6336c', does: ['small', 'large', 'extras'] }, { name: 'Rafa', c: '#e3a008', does: ['large', 'extras'] }, { name: 'Nina', c: '#138a92', does: ['small', 'cats', 'extras'] }],
    svc: [
      S('bathS', 'small', 'Bath & brush, small dog', 'Baño y cepillado, perro pequeño', 45, 60), S('groomS', 'small', 'Full groom, small dog', 'Corte completo, perro pequeño', 65, 90),
      S('bathL', 'large', 'Bath & brush, large dog', 'Baño y cepillado, perro grande', 70, 75), S('groomL', 'large', 'Full groom, large dog', 'Corte completo, perro grande', 95, 120),
      S('catg', 'cats', 'Cat groom', 'Aseo de gato', 80, 90), S('nailt', 'extras', 'Nail trim', 'Corte de uñas', 15, 15), S('teeth', 'extras', 'Teeth brushing', 'Cepillado de dientes', 12, 10)
    ],
    bun: [{ en: 'Spa day, small dog', es: 'Día de spa, perro pequeño', items: ['groomS', 'nailt', 'teeth'], off: 15 }],
    pkgs: [{ en: '4 baths, small dog', es: '4 baños, perro pequeño', svc: 'bathS', n: 4, price: 160 }],
    notes: ['Coco (poodle): teddy bear cut. Nervous with dryers.', 'Max (labrador): muy amigable, suelta mucho pelo.', 'Luna (cat): quick handling, no sedation.', 'Bella (shih tzu): top knot with a bow.', '', 'Rocky: muerde si le tocan las patas.', 'Two dogs, book back to back.']
  },
  immigration: {
    hours: { 0: null, 1: [540, 1020], 2: [540, 1020], 3: [540, 1020], 4: [540, 1080], 5: [540, 1020], 6: [600, 840] },
    en: 'Immigration services', es: 'Servicios de inmigración',
    words: { en: ['specialist', 'specialists'], es: ['especialista', 'especialistas'] },
    sample: 'Puentes Immigration Services', color: '#1f4e8c',
    feat: ['deposit', 'waitlist', 'packages'],
    cats: [{ id: 'consult', en: 'Consultations', es: 'Consultas' }, { id: 'family', en: 'Family & residency', es: 'Familia y residencia' }, { id: 'work', en: 'Work & renewals', es: 'Trabajo y renovaciones' }, { id: 'citizen', en: 'Citizenship', es: 'Ciudadanía' }],
    staff: [{ name: 'Atty. Morales', c: '#1f4e8c', does: ['consult', 'family', 'citizen'] }, { name: 'Paola', c: '#138a92', does: ['work', 'citizen'] }, { name: 'Jorge', c: '#e3a008', does: ['consult', 'family', 'work'] }],
    svc: [
      S('screen', 'consult', 'Free 15-min phone screening', 'Llamada inicial gratis de 15 min', 0, 15), S('consult', 'consult', 'Initial consultation', 'Consulta inicial', 150, 60), S('review', 'consult', 'Case review follow-up', 'Seguimiento de su caso', 75, 30),
      S('petition', 'family', 'Family petition intake', 'Inicio de petición familiar', 250, 90), S('adjust', 'family', 'Green card (adjustment) intake', 'Inicio de residencia (ajuste de estatus)', 300, 90),
      S('ead', 'work', 'Work permit application prep', 'Preparación de permiso de trabajo', 150, 60), S('renew', 'work', 'Green card renewal prep', 'Preparación de renovación de residencia', 150, 45),
      S('n400', 'citizen', 'Citizenship application prep', 'Preparación de solicitud de ciudadanía', 300, 90), S('mock', 'citizen', 'Citizenship interview practice', 'Práctica para la entrevista de ciudadanía', 75, 45)
    ],
    bun: [{ en: 'Citizenship prep + interview practice', es: 'Ciudadanía + práctica de entrevista', items: ['n400', 'mock'], off: 10 }],
    pkgs: [{ en: '3 interview practice sessions', es: '3 prácticas de entrevista', svc: 'mock', n: 3, price: 195 }],
    notes: ['Needs a Spanish interpreter at the interview.', 'Trae copia de pasaporte y acta de nacimiento.', 'Biometrics appointment already scheduled.', 'Prefers evening calls after 5 pm.', '', 'Waiting on a receipt notice; check status next visit.', 'Viene con su esposo; ambos aplican.']
  },
  other: {
    hours: { 0: null, 1: [540, 1020], 2: [540, 1020], 3: [540, 1020], 4: [540, 1020], 5: [540, 1020], 6: null },
    en: 'Other business', es: 'Otro negocio',
    words: { en: ['team member', 'team members'], es: ['miembro del equipo', 'miembros del equipo'] },
    sample: 'My Business', color: '#ff5a3c',
    feat: ['waitlist'],
    cats: [{ id: 'general', en: 'Services', es: 'Servicios' }],
    staff: [{ name: 'Alex', c: '#ff5a3c', does: ['general'] }, { name: 'Sam', c: '#138a92', does: ['general'] }],
    svc: [S('consult', 'general', 'Consultation, 30 min', 'Consulta, 30 min', 40, 30), S('std', 'general', 'Standard appointment', 'Cita estándar', 75, 60), S('ext', 'general', 'Extended appointment', 'Cita extendida', 110, 90)],
    bun: [], pkgs: [],
    notes: ['Prefers text over calls.', 'Prefiere citas por la tarde.', '', 'Referred by a friend.', '', 'Needs parking info.', 'Habla solo español.']
  }
};
