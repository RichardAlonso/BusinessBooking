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
      S('fill', 'nails', 'Acrylic fill', 'Relleno de acrílico', 45, 60), S('pedi', 'nails', 'Spa pedicure', 'Pedicure spa', 45, 50), S('art', 'nails', 'Nail art add-on', 'Diseño de uñas (extra)', 10, 15),
      S('cut', 'hair', "Women's cut & style", 'Corte y peinado de dama', 55, 60), S('blowout', 'hair', 'Blowout', 'Blower y secado', 40, 45),
      S('color', 'hair', 'Full color', 'Tinte completo', 110, 120), S('balayage', 'hair', 'Balayage', 'Balayage', 185, 180), S('treat', 'hair', 'Deep conditioning', 'Tratamiento hidratante', 25, 20),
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
      S('lineup', 'cuts', 'Line-up', 'Perfilado', 15, 15), S('design', 'cuts', 'Hair design add-on', 'Diseño en el cabello (extra)', 10, 15),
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
