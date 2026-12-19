import type { DimensionId, LevelId } from '../lib/types'

export type AreaId = 'ejecucion' | 'relacional' | 'interior' | 'exploracion'

export const AREAS: Record<AreaId, { name: string; profileTitle: string; profileLead: string }> = {
  ejecucion: {
    name: 'ejecución y método',
    profileTitle: 'Perfil orientado a la acción y el método',
    profileLead: 'tus puntuaciones más altas se agrupan en dimensiones relacionadas con llevar las cosas a término',
  },
  relacional: {
    name: 'relación con los demás y gestión emocional',
    profileTitle: 'Perfil orientado a las personas',
    profileLead: 'tus puntuaciones más altas se agrupan en dimensiones relacionadas con las emociones y los vínculos',
  },
  interior: {
    name: 'solidez interior',
    profileTitle: 'Perfil de solidez interior',
    profileLead: 'tus puntuaciones más altas se agrupan en dimensiones relacionadas con la seguridad y la capacidad de sobreponerte',
  },
  exploracion: {
    name: 'exploración e ideas',
    profileTitle: 'Perfil explorador y creativo',
    profileLead: 'tus puntuaciones más altas se agrupan en dimensiones relacionadas con la curiosidad y la generación de ideas',
  },
}

export interface LevelText {
  meaning: string
  example: string
}

export interface DimensionContent {
  id: DimensionId
  name: string
  tagline: string
  description: string
  area: AreaId
  levels: Record<LevelId, LevelText>
  /** Frases breves para el resumen general (en segunda persona). */
  highPhrase: string
  lowPhrase: string
  strength: {
    contributes: string
    leverage: string[]
    situations: string[]
  }
  growth: {
    aspects: string[]
    recommendations: string[]
    exercise: { title: string; description: string }
    routine: string[]
  }
  plan: {
    goal: string
    weekly: string[]
    /** Cómo usar esta dimensión, cuando es fortaleza, como palanca para otras. */
    lever: string
  }
}

export const DIMENSIONS: Record<DimensionId, DimensionContent> = {
  disciplina: {
    id: 'disciplina',
    name: 'Disciplina',
    tagline: 'Autocontrol en el día a día',
    description:
      'Capacidad para hacer lo que te has propuesto en el momento en que toca, aunque no apetezca y haya distracciones.',
    area: 'ejecucion',
    levels: {
      bajo: {
        meaning:
          'En este momento, tus respuestas sugieren que tiendes a dejarte llevar por el estado de ánimo o por lo inmediato a la hora de ponerte con tus tareas.',
        example: 'Es posible que una tarea importante se quede para «mañana» varias veces hasta que la fecha límite obliga a hacerla.',
      },
      medioBajo: {
        meaning:
          'Cumples con lo que te propones cuando hay motivación o presión externa, aunque te cuesta más mantenerlo cuando depende solo de ti.',
        example: 'Quizá arrancas la semana con un buen plan y, a mitad, las distracciones empiezan a ganar terreno.',
      },
      medio: {
        meaning:
          'Combinas días de buena autorregulación con otros en los que cuesta más. Tu disciplina funciona, pero depende bastante del contexto.',
        example: 'Mantienes algunas rutinas con regularidad y otras aparecen y desaparecen según la carga de la semana.',
      },
      medioAlto: {
        meaning:
          'Sueles cumplir lo que te propones sin necesidad de supervisión, aunque haya momentos puntuales en los que la apatía o las distracciones se imponen.',
        example: 'Normalmente terminas lo que empiezas en el día previsto, aunque te apetezca más hacer otra cosa.',
      },
      alto: {
        meaning:
          'Tus respuestas indican una clara tendencia a cumplir tus compromisos con independencia de las ganas o de las distracciones del momento.',
        example: 'Si has decidido entrenar o estudiar a una hora concreta, lo haces aunque ese día no te apetezca.',
      },
    },
    highPhrase: 'tiendes a cumplir lo que te propones aunque no apetezca',
    lowPhrase: 'ponerte con las tareas cuando no apetecen puede costarte más',
    strength: {
      contributes:
        'Fiabilidad. Las personas y los equipos saben que lo acordado se hará, y tú puedes construir resultados a base de pequeños esfuerzos sostenidos.',
      leverage: [
        'Úsala para instaurar hábitos que otras dimensiones necesitan: una rutina diaria es tu mejor herramienta.',
        'Asume compromisos que dependan de la regularidad, como formaciones o proyectos con entregas periódicas.',
        'Comparte tus métodos: explicar cómo te organizas ayuda a otras personas y refuerza tu propio sistema.',
      ],
      situations: ['Preparación de exámenes u oposiciones', 'Proyectos con plazos exigentes', 'Cambios de hábitos de salud'],
    },
    growth: {
      aspects: ['Empezar las tareas sin esperar a «tener ganas»', 'Reducir las distracciones mientras trabajas', 'Cumplir los horarios que te fijas'],
      recommendations: [
        'Aplica la regla de los dos minutos: si una tarea lleva menos de dos minutos, hazla en el momento.',
        'Trabaja en bloques de 25 minutos con el móvil fuera de tu alcance y una pausa breve al terminar.',
        'Decide la tarea más importante del día la noche anterior para no gastar energía eligiendo.',
      ],
      exercise: {
        title: 'Empezar en pequeño',
        description:
          'Elige una tarea que llevas tiempo posponiendo y comprométete solo a dedicarle 5 minutos hoy. Al terminar, decide si continúas. Empezar suele ser la parte más difícil.',
      },
      routine: ['Una hora fija para la tarea principal del día', 'El móvil en otra habitación durante los bloques de concentración', 'Una revisión de dos minutos al final del día: ¿qué hice de lo previsto?'],
    },
    plan: {
      goal: 'Completar la tarea más importante de cada día antes de mediodía durante cuatro semanas.',
      weekly: [
        'Define cada noche la tarea prioritaria del día siguiente.',
        'Haz al menos tres bloques de 25 minutos sin móvil.',
        'Registra cada día si cumpliste la tarea prioritaria (sí / no).',
      ],
      lever: 'convierte lo que quieres trabajar en una cita fija en tu agenda y cúmplela como cualquier otro compromiso',
    },
  },

  constancia: {
    id: 'constancia',
    name: 'Constancia',
    tagline: 'Persistencia a largo plazo',
    description:
      'Tendencia a mantener el esfuerzo y el interés en un mismo objetivo durante semanas o meses, aunque los resultados tarden en llegar.',
    area: 'ejecucion',
    levels: {
      bajo: {
        meaning:
          'Tus respuestas apuntan a que, por ahora, te resulta difícil sostener un mismo objetivo cuando pierde la novedad o los resultados no son inmediatos.',
        example: 'Puede que te apuntes con entusiasmo a una actividad y la dejes al cabo de pocas semanas.',
      },
      medioBajo: {
        meaning:
          'Mantienes algunos proyectos en el tiempo, pero es frecuente que cambies de foco antes de llegar al final.',
        example: 'Quizá tienes varios proyectos empezados y pocos terminados.',
      },
      medio: {
        meaning:
          'Persistes en lo que de verdad te importa, aunque los objetivos menos motivadores tienden a quedarse por el camino.',
        example: 'Mantienes un hobby durante años, pero otras metas, como aprender un idioma, van a rachas.',
      },
      medioAlto: {
        meaning: 'Sueles mantener tus objetivos en el tiempo y retomarlos con facilidad tras una interrupción.',
        example: 'Si vuelves de vacaciones, recuperas tus rutinas en pocos días sin necesidad de empezar de cero.',
      },
      alto: {
        meaning:
          'Muestras una clara capacidad para sostener el esfuerzo durante largos periodos, incluso cuando el progreso es lento o poco visible.',
        example: 'Puedes dedicar meses a un proyecto de fondo sin que la falta de resultados rápidos te haga abandonar.',
      },
    },
    highPhrase: 'sostienes tus objetivos durante largos periodos',
    lowPhrase: 'mantener el foco cuando un objetivo pierde la novedad es un reto para ti',
    strength: {
      contributes:
        'Capacidad para alcanzar metas que requieren tiempo: formación, salud, proyectos personales o profesionales que no se resuelven en días.',
      leverage: [
        'Elige uno o dos objetivos de largo recorrido y dales prioridad; tu persistencia rinde más cuando no se reparte.',
        'Documenta tu progreso: ver la trayectoria acumulada refuerza tu motivación.',
        'Acompaña a otras personas en procesos largos; tu experiencia les ayuda a no abandonar.',
      ],
      situations: ['Aprendizaje de idiomas o instrumentos', 'Carreras y formaciones largas', 'Proyectos emprendedores en fase inicial'],
    },
    growth: {
      aspects: ['Mantener el interés cuando desaparece la novedad', 'Terminar antes de empezar algo nuevo', 'Recuperar las rutinas tras una pausa'],
      recommendations: [
        'Divide los objetivos largos en hitos de dos semanas con un resultado visible al final de cada uno.',
        'Limita los proyectos activos a un máximo de tres; anota las ideas nuevas en una lista de «más adelante».',
        'Prepara un plan de reenganche: la versión mínima de tu rutina para los días tras una interrupción.',
      ],
      exercise: {
        title: 'La cadena visible',
        description:
          'Marca en un calendario cada día que avances, aunque sea poco, en tu objetivo principal. El reto es no romper la cadena dos días seguidos.',
      },
      routine: ['Una revisión semanal del objetivo principal', 'Una versión mínima de la rutina para días complicados', 'Celebrar cada hito alcanzado'],
    },
    plan: {
      goal: 'Avanzar en un único objetivo de fondo al menos cinco días por semana durante un mes.',
      weekly: [
        'Elige un objetivo principal y escribe por qué es importante para ti.',
        'Marca en un calendario cada día que avances, aunque sea 10 minutos.',
        'Dedica 10 minutos el domingo a revisar el avance de la semana.',
      ],
      lever: 'trátalo como un proyecto de fondo y comprométete a mantenerlo un número concreto de semanas antes de valorar resultados',
    },
  },

  inteligenciaEmocional: {
    id: 'inteligenciaEmocional',
    name: 'Inteligencia emocional',
    tagline: 'Entender y gestionar emociones',
    description:
      'Capacidad para reconocer tus emociones y las de los demás, comprenderlas y regular tu respuesta ante ellas.',
    area: 'relacional',
    levels: {
      bajo: {
        meaning:
          'Por ahora, tus respuestas indican que identificar lo que sientes, o lo que sienten otras personas, puede resultarte poco natural, y que las emociones intensas a veces toman el control.',
        example: 'Quizá después de una discusión te das cuenta de que había en ti más tensión de la que creías.',
      },
      medioBajo: {
        meaning:
          'Reconoces tus emociones con cierta claridad, aunque regularlas en momentos tensos o interpretar las de los demás te supone más esfuerzo.',
        example: 'Puede que notes que alguien está molesto, pero no tengas claro el motivo ni cómo abordarlo.',
      },
      medio: {
        meaning:
          'Gestionas bien las emociones en situaciones cotidianas, aunque en momentos de mucha carga emocional te cuesta más mantener el equilibrio.',
        example: 'En el día a día eres una persona empática, pero bajo mucho estrés tu paciencia se resiente.',
      },
      medioAlto: {
        meaning:
          'Sueles identificar lo que sientes y percibir el estado de ánimo de los demás, y en general sabes cómo calmarte cuando algo te altera.',
        example: 'Detectas cuándo un compañero necesita apoyo y ajustas tu forma de hablarle.',
      },
      alto: {
        meaning:
          'Tus respuestas reflejan una gran facilidad para comprender tus emociones y las ajenas, y para responder a ellas de forma serena.',
        example: 'En una conversación difícil, puedes nombrar lo que sientes sin perder la calma y entender la postura de la otra persona.',
      },
    },
    highPhrase: 'comprendes y gestionas bien tus emociones y las de los demás',
    lowPhrase: 'poner nombre a las emociones y regularlas en momentos tensos puede requerirte más esfuerzo',
    strength: {
      contributes:
        'Relaciones más sanas, buena comunicación y capacidad para afrontar conflictos sin que escalen. Es una base sólida para liderar y colaborar.',
      leverage: [
        'Ofrécete como mediador en conversaciones difíciles; tu calma ayuda a que todos se escuchen.',
        'Usa tu lectura emocional para adaptar cómo comunicas una mala noticia o una petición.',
        'Practica la escucha activa: es una forma de ayudar que ya se te da bien.',
      ],
      situations: ['Gestión de equipos', 'Atención a clientes o pacientes', 'Negociaciones y conflictos familiares'],
    },
    growth: {
      aspects: ['Identificar con precisión lo que sientes', 'Pausar antes de reaccionar', 'Entender el punto de vista emocional de otras personas'],
      recommendations: [
        'Amplía tu vocabulario emocional: en lugar de «estoy mal», intenta precisar (frustración, cansancio, decepción…).',
        'Antes de responder en un momento tenso, haz tres respiraciones lentas o pospón la respuesta.',
        'En tus conversaciones, pregunta «¿cómo lo estás viviendo?» y escucha sin interrumpir.',
      ],
      exercise: {
        title: 'Diario emocional de tres líneas',
        description:
          'Cada noche anota: qué emoción fue la más intensa del día, qué la provocó y cómo respondiste. Al cabo de una semana, busca patrones.',
      },
      routine: ['Un registro breve de emociones al final del día', 'Una pausa consciente antes de responder mensajes que te alteran', 'Una conversación diaria en la que solo escuchas'],
    },
    plan: {
      goal: 'Registrar tus emociones cada día durante cuatro semanas y aplicar una pausa antes de reaccionar en situaciones tensas.',
      weekly: [
        'Completa el diario emocional de tres líneas al menos cinco noches.',
        'Aplica la regla de las tres respiraciones en al menos dos situaciones tensas.',
        'Ten una conversación en la que tu objetivo sea solo comprender a la otra persona.',
      ],
      lever: 'observa qué emociones aparecen cuando trabajas en ello y úsalas como información para ajustar el ritmo',
    },
  },

  sociabilidad: {
    id: 'sociabilidad',
    name: 'Sociabilidad',
    tagline: 'Conexión con los demás',
    description:
      'Tendencia a buscar la compañía de otras personas, disfrutar de la interacción social y tomar la iniciativa en las relaciones.',
    area: 'relacional',
    levels: {
      bajo: {
        meaning:
          'Tus respuestas sugieren una preferencia marcada por los espacios propios y la tranquilidad. No es un defecto: indica que recargas energía de otra manera.',
        example: 'Probablemente disfrutas más de una tarde de lectura o de una conversación a solas que de una fiesta con mucha gente.',
      },
      medioBajo: {
        meaning:
          'Te encuentras a gusto sobre todo en círculos reducidos y de confianza; iniciar contactos nuevos te supone un esfuerzo extra.',
        example: 'En un evento, tiendes a quedarte con las personas que ya conoces.',
      },
      medio: {
        meaning:
          'Disfrutas de la vida social en su justa medida y alternas con facilidad entre momentos de compañía y momentos a solas.',
        example: 'Te apuntas a planes con amigos con gusto, pero valoras también tus ratos en solitario.',
      },
      medioAlto: {
        meaning: 'Te resulta fácil relacionarte, disfrutas conociendo gente y a menudo tomas la iniciativa en los planes.',
        example: 'Sueles ser quien propone quedar o quien rompe el hielo en un grupo nuevo.',
      },
      alto: {
        meaning:
          'Tus respuestas reflejan una gran facilidad y gusto por la interacción social: la compañía te da energía y creas vínculos con rapidez.',
        example: 'En un entorno nuevo, en poco tiempo ya has hablado con buena parte de las personas.',
      },
    },
    highPhrase: 'disfrutas de la compañía y conectas con facilidad',
    lowPhrase: 'prefieres círculos reducidos y espacios propios',
    strength: {
      contributes:
        'Redes de apoyo amplias, facilidad para colaborar y para abrir puertas. Generas un buen clima en los grupos.',
      leverage: [
        'Pon en contacto a personas que podrían ayudarse entre sí; tu red multiplica su valor.',
        'Asume roles de representación o de acogida de personas nuevas.',
        'Apóyate en otras personas para tus propios objetivos: un compañero de hábitos aumenta tus probabilidades de éxito.',
      ],
      situations: ['Trabajo en equipo y networking', 'Ventas y relaciones públicas', 'Organización de actividades comunitarias'],
    },
    growth: {
      aspects: ['Iniciar conversaciones con personas nuevas', 'Mantener el contacto con tu red', 'Participar en grupos sin sentir que debes ser el centro'],
      recommendations: [
        'Prepara dos o tres preguntas abiertas para romper el hielo en situaciones sociales.',
        'Escribe cada semana a una persona con la que hace tiempo que no hablas.',
        'Busca actividades estructuradas (clubes, voluntariado, clases) donde la interacción surge sola.',
      ],
      exercise: {
        title: 'Una conversación nueva',
        description:
          'Esta semana, inicia una conversación breve con alguien con quien normalmente no hablarías: un vecino, un compañero de otro equipo. Basta con un par de minutos.',
      },
      routine: ['Un mensaje semanal a alguien de tu red', 'Un plan social al mes propuesto por ti', 'Respetar también tus tiempos de descanso social'],
    },
    plan: {
      goal: 'Retomar el contacto con cuatro personas y proponer al menos un plan durante el próximo mes.',
      weekly: [
        'Escribe a una persona con la que hace tiempo que no hablas.',
        'Inicia una conversación breve con alguien nuevo.',
        'Reserva también un momento de descanso para ti; la sociabilidad se cultiva mejor sin agotarse.',
      ],
      lever: 'busca a alguien con quien compartir el objetivo: rendir cuentas a otra persona aumenta el compromiso',
    },
  },

  confianza: {
    id: 'confianza',
    name: 'Confianza personal',
    tagline: 'Seguridad en tus capacidades',
    description:
      'Grado de seguridad en tu propio criterio y en tu capacidad para afrontar retos, resolver problemas y aprender.',
    area: 'interior',
    levels: {
      bajo: {
        meaning:
          'En este momento tus respuestas reflejan dudas frecuentes sobre tu propio valor o tu criterio. Es algo muy común y que puede fortalecerse con práctica.',
        example: 'Quizá evitas dar tu opinión en una reunión por miedo a equivocarte, aunque luego compruebas que tenías razón.',
      },
      medioBajo: {
        meaning:
          'Confías en ti en terrenos conocidos, pero ante la opinión de otros o los retos nuevos aparecen más dudas.',
        example: 'Puede que cambies de opinión con facilidad si alguien con más seguridad te contradice.',
      },
      medio: {
        meaning:
          'Tienes una confianza razonable en tus capacidades, que fluctúa según la situación y las personas presentes.',
        example: 'Te sientes con seguridad en tu trabajo habitual, pero un reto nuevo te genera algunas dudas al principio.',
      },
      medioAlto: {
        meaning:
          'En general confías en tu criterio y en tu capacidad para resolver problemas, aunque haya momentos puntuales de inseguridad.',
        example: 'Asumes un encargo nuevo con la tranquilidad de saber que aprenderás lo que haga falta.',
      },
      alto: {
        meaning:
          'Tus respuestas indican una sólida seguridad personal: defiendes tus ideas con serenidad y afrontas los retos con convicción.',
        example: 'Puedes mantener una opinión minoritaria en un grupo sin que eso te incomode.',
      },
    },
    highPhrase: 'confías en tu criterio y en tu capacidad para afrontar retos',
    lowPhrase: 'las dudas sobre tus propias capacidades pueden pesar en algunos momentos',
    strength: {
      contributes:
        'Capacidad de decisión, iniciativa y disposición a asumir retos. Tu seguridad también transmite tranquilidad a quienes te rodean.',
      leverage: [
        'Preséntate a proyectos o responsabilidades que supongan un salto; tu seguridad te ayudará a adaptarte.',
        'Da tu opinión en las reuniones: tu punto de vista enriquece las decisiones del grupo.',
        'Combina tu confianza con la escucha: preguntar por otras opiniones la hace aún más valiosa.',
      ],
      situations: ['Presentaciones y entrevistas', 'Toma de decisiones con incertidumbre', 'Liderazgo de proyectos nuevos'],
    },
    growth: {
      aspects: ['Reconocer tus logros y capacidades', 'Mantener tu criterio ante el desacuerdo', 'Reducir las comparaciones con otras personas'],
      recommendations: [
        'Lleva un registro de logros: anota cada semana tres cosas que hiciste bien, por pequeñas que sean.',
        'Antes de una reunión, escribe tu opinión sobre el tema; así te resultará más fácil expresarla.',
        'Cuando te compares, cambia la referencia: compárate con quien eras hace un año.',
      ],
      exercise: {
        title: 'Inventario de evidencias',
        description:
          'Escribe un reto que hayas superado en el pasado y detalla qué capacidades pusiste en juego. Vuelve a leerlo cuando aparezcan las dudas ante un reto nuevo.',
      },
      routine: ['Tres logros anotados cada semana', 'Una opinión expresada en cada reunión', 'Un pequeño reto semanal fuera de tu zona de comodidad'],
    },
    plan: {
      goal: 'Expresar tu opinión al menos una vez en cada reunión o conversación de grupo y registrar tus logros semanales durante un mes.',
      weekly: [
        'Anota tres cosas que hayas hecho bien esta semana.',
        'Expresa tu punto de vista en una situación en la que normalmente callarías.',
        'Asume un pequeño reto nuevo y anota qué aprendiste.',
      ],
      lever: 'atrévete a fijar un objetivo un poco más exigente de lo habitual: tu seguridad te ayudará a sostenerlo',
    },
  },

  ambicion: {
    id: 'ambicion',
    name: 'Ambición',
    tagline: 'Impulso hacia metas exigentes',
    description:
      'Grado en que te planteas metas desafiantes y te motiva progresar y superar tus propios resultados.',
    area: 'ejecucion',
    levels: {
      bajo: {
        meaning:
          'Tus respuestas indican que, en esta etapa, priorizas la estabilidad y la satisfacción con lo que tienes por encima de perseguir metas más altas. Puede ser una elección perfectamente válida.',
        example: 'Valoras más la tranquilidad de tu situación actual que un ascenso que implique más presión.',
      },
      medioBajo: {
        meaning:
          'Te planteas mejoras puntuales, aunque no sueles buscar retos exigentes de forma activa.',
        example: 'Si surge una oportunidad la valoras, pero rara vez la buscas por iniciativa propia.',
      },
      medio: {
        meaning: 'Equilibras el deseo de progresar con la satisfacción por lo conseguido. Te fijas metas, pero sin que dominen tu vida.',
        example: 'Tienes objetivos claros en algunas áreas y en otras te encuentras a gusto como estás.',
      },
      medioAlto: {
        meaning: 'Te motiva progresar y sueles marcarte objetivos que te exigen dar un paso más.',
        example: 'Cuando alcanzas una meta, enseguida piensas en cuál será la siguiente.',
      },
      alto: {
        meaning:
          'Tus respuestas reflejan un fuerte impulso por crecer, superarte y alcanzar metas exigentes en lo personal o lo profesional.',
        example: 'Te fijas objetivos ambiciosos de forma habitual y te motiva medir tu progreso respecto a ellos.',
      },
    },
    highPhrase: 'te motiva progresar y fijarte metas exigentes',
    lowPhrase: 'en esta etapa priorizas la estabilidad frente a metas más exigentes',
    strength: {
      contributes:
        'Energía para crecer, iniciativa y capacidad para tirar de proyectos y equipos hacia resultados mejores.',
      leverage: [
        'Concreta tu ambición en objetivos medibles con fecha; así se convierte en avances reales.',
        'Elige retos alineados con tus valores para que el esfuerzo sea sostenible.',
        'Comparte tu visión con otras personas: la ambición bien comunicada inspira a los equipos.',
      ],
      situations: ['Desarrollo profesional', 'Emprendimiento', 'Deporte y retos personales'],
    },
    growth: {
      aspects: ['Definir qué quieres conseguir', 'Plantear metas algo más exigentes', 'Conectar los objetivos con lo que te motiva'],
      recommendations: [
        'Escribe cómo te gustaría que fuera tu vida dentro de tres años en tres áreas: trabajo, relaciones y bienestar.',
        'Elige una meta que hoy te parezca alcanzable y súbela un 10 %.',
        'Busca referentes: personas que han recorrido un camino que te interesa y averigua cómo lo hicieron.',
      ],
      exercise: {
        title: 'Carta desde el futuro',
        description:
          'Escribe una carta de tu yo de dentro de tres años contándote qué ha conseguido y qué pasos dio. Extrae de ella un primer objetivo concreto.',
      },
      routine: ['Una meta semanal concreta y medible', 'Un rato al mes para revisar tus objetivos', 'Una conversación con alguien que te inspire'],
    },
    plan: {
      goal: 'Definir una meta significativa a tres meses y dar el primer paso concreto este mes.',
      weekly: [
        'Escribe qué te gustaría haber conseguido dentro de tres meses.',
        'Divide esa meta en tres pasos y da el primero.',
        'Habla con una persona que haya logrado algo parecido.',
      ],
      lever: 'define una meta concreta y medible para esa área: tu impulso por progresar hará el resto',
    },
  },

  creatividad: {
    id: 'creatividad',
    name: 'Creatividad',
    tagline: 'Ideas y soluciones nuevas',
    description:
      'Facilidad para generar ideas originales, imaginar alternativas y crear cosas propias.',
    area: 'exploracion',
    levels: {
      bajo: {
        meaning:
          'Tus respuestas indican una preferencia clara por los métodos probados y las instrucciones definidas. Esto aporta fiabilidad, aunque puede limitar las alternativas cuando lo habitual no funciona.',
        example: 'Ante un problema nuevo, prefieres buscar cómo se ha resuelto antes en lugar de inventar una solución.',
      },
      medioBajo: {
        meaning:
          'Puedes aportar ideas cuando se te pide, aunque tiendes a apoyarte en soluciones conocidas.',
        example: 'En una lluvia de ideas participas, pero te sientes con más comodidad mejorando propuestas ajenas que generando las tuyas.',
      },
      medio: {
        meaning:
          'Combinas lo conocido con aportaciones propias. Tu creatividad aparece sobre todo en los temas que te interesan.',
        example: 'Despliegas tu creatividad en tu afición favorita, mientras que en otras áreas prefieres lo práctico.',
      },
      medioAlto: {
        meaning: 'Se te ocurren ideas con facilidad y disfrutas buscando enfoques diferentes a los problemas.',
        example: 'Cuando algo no funciona, eres de las personas que proponen probar otra forma de hacerlo.',
      },
      alto: {
        meaning:
          'Tus respuestas reflejan una gran facilidad para imaginar, crear y encontrar soluciones originales.',
        example: 'A menudo tienes más ideas de las que puedes llevar a cabo y disfrutas dando forma a proyectos propios.',
      },
    },
    highPhrase: 'generas ideas y soluciones originales con facilidad',
    lowPhrase: 'prefieres apoyarte en métodos probados antes que en ideas nuevas',
    strength: {
      contributes:
        'Soluciones nuevas a problemas viejos, capacidad para innovar y para hacer más interesante cualquier proyecto.',
      leverage: [
        'Reserva tiempo para crear sin un objetivo concreto: es donde surgen tus mejores ideas.',
        'Úsala para resolver problemas de otras áreas de tu vida, no solo en lo artístico.',
        'Rodéate de personas organizadas que te ayuden a llevar tus ideas a la práctica.',
      ],
      situations: ['Resolución de problemas complejos', 'Diseño y comunicación', 'Proyectos personales y emprendimiento'],
    },
    growth: {
      aspects: ['Generar varias alternativas antes de decidir', 'Atreverte a proponer ideas propias', 'Dedicar tiempo a crear'],
      recommendations: [
        'Ante cualquier problema, obliga a tu mente a encontrar al menos tres soluciones antes de elegir una.',
        'Lleva contigo una libreta o nota en el móvil para capturar ideas en cuanto aparezcan.',
        'Cambia una pequeña rutina cada semana (otro camino, otra receta) para entrenar la flexibilidad.',
      ],
      exercise: {
        title: 'Diez usos',
        description:
          'Elige un objeto cotidiano (un clip, una taza) y escribe en cinco minutos diez usos distintos para él. Las ideas absurdas también cuentan: se trata de soltar la imaginación.',
      },
      routine: ['Cinco minutos diarios de ideas sin juzgar', 'Una actividad creativa semanal', 'Tres alternativas antes de cada decisión importante'],
    },
    plan: {
      goal: 'Dedicar una sesión semanal a una actividad creativa y capturar al menos una idea al día durante un mes.',
      weekly: [
        'Anota al menos una idea nueva al día, sin juzgarla.',
        'Dedica 30 minutos a crear algo propio (escribir, dibujar, cocinar, construir).',
        'Ante un problema de la semana, genera tres soluciones distintas.',
      ],
      lever: 'diseña tu propia forma de trabajarlo: un método que te resulte original y divertido es más fácil de mantener',
    },
  },

  resiliencia: {
    id: 'resiliencia',
    name: 'Resiliencia',
    tagline: 'Recuperación ante la adversidad',
    description:
      'Capacidad para recuperarte de los contratiempos, mantener la claridad bajo presión y aprender de las dificultades.',
    area: 'interior',
    levels: {
      bajo: {
        meaning:
          'Tus respuestas sugieren que, en este momento, los contratiempos te afectan con intensidad y durante bastante tiempo. Es una capacidad que se puede entrenar y que mejora con apoyos adecuados.',
        example: 'Un comentario negativo en el trabajo puede ocupar tus pensamientos durante días.',
      },
      medioBajo: {
        meaning: 'Te recuperas de los problemas, aunque te lleva tiempo y en momentos de presión tiendes a anticipar lo peor.',
        example: 'Ante un imprevisto importante, te cuesta pensar con claridad hasta que pasa la primera impresión.',
      },
      medio: {
        meaning:
          'Afrontas bien los contratiempos habituales; los golpes más fuertes te afectan más, pero acabas reponiéndote.',
        example: 'Un mal día no te dura mucho, aunque una decepción importante te puede costar algunas semanas.',
      },
      medioAlto: {
        meaning: 'Sueles recuperarte con relativa rapidez y extraer aprendizajes de las situaciones difíciles.',
        example: 'Tras un fracaso, al cabo de poco tiempo ya estás pensando en qué harás diferente la próxima vez.',
      },
      alto: {
        meaning:
          'Tus respuestas reflejan una gran capacidad para sobreponerte a la adversidad y mantener la claridad bajo presión.',
        example: 'En una crisis, eres de las personas que mantienen la calma y ayudan a buscar soluciones.',
      },
    },
    highPhrase: 'te sobrepones con rapidez a los contratiempos',
    lowPhrase: 'los contratiempos pueden afectarte durante más tiempo del que te gustaría',
    strength: {
      contributes:
        'Estabilidad en momentos difíciles, capacidad para aprender de los errores y para sostener a otras personas en las crisis.',
      leverage: [
        'Asume retos con riesgo de fallar: tu capacidad de recuperación reduce su coste.',
        'Comparte cómo gestionas los fracasos; puede ser de gran ayuda para otras personas.',
        'Aprovecha los momentos de presión para tomar la iniciativa con calma.',
      ],
      situations: ['Gestión de crisis', 'Entornos cambiantes o inciertos', 'Procesos largos con altibajos'],
    },
    growth: {
      aspects: ['Recuperarte antes tras un contratiempo', 'Reducir los pensamientos catastrofistas', 'Encontrar aprendizajes en lo que sale mal'],
      recommendations: [
        'Cuando algo salga mal, pregúntate: ¿qué parte depende de mí y cuál no? Céntrate en la primera.',
        'Cuida los básicos (sueño, movimiento, contacto social): son la base de la recuperación emocional.',
        'Habla de tus dificultades con alguien de confianza; compartirlas reduce su peso.',
      ],
      exercise: {
        title: 'Tres preguntas tras un tropiezo',
        description:
          'La próxima vez que algo no salga como esperabas, escribe: ¿qué ha pasado exactamente?, ¿qué estaba bajo mi control? y ¿qué haría distinto? Cierra con una acción concreta.',
      },
      routine: ['Siete u ocho horas de sueño como prioridad', 'Un rato de movimiento diario', 'Un repaso semanal de lo aprendido'],
    },
    plan: {
      goal: 'Aplicar las tres preguntas tras cada contratiempo y cuidar los hábitos básicos de recuperación durante un mes.',
      weekly: [
        'Ante cualquier contratiempo, responde por escrito las tres preguntas.',
        'Muévete al menos 20 minutos cinco días de la semana.',
        'Comparte con alguien de confianza algo que te haya preocupado.',
      ],
      lever: 'acepta que habrá semanas peores: tu capacidad de recuperación te permitirá retomar sin desanimarte',
    },
  },

  organizacion: {
    id: 'organizacion',
    name: 'Organización',
    tagline: 'Orden y planificación',
    description:
      'Tendencia a planificar, mantener el orden en tus espacios y gestionar tus tareas, citas y plazos de forma sistemática.',
    area: 'ejecucion',
    levels: {
      bajo: {
        meaning:
          'Tus respuestas sugieren que, por ahora, funcionas de manera más espontánea que planificada, lo que te aporta flexibilidad, aunque a veces genera olvidos o prisas.',
        example: 'Quizá te das cuenta de una fecha límite cuando ya está muy cerca, o pierdes tiempo buscando cosas.',
      },
      medioBajo: {
        meaning: 'Te organizas cuando la situación lo exige, pero no tienes un sistema estable para hacerlo.',
        example: 'Haces listas en épocas de mucho trabajo y las abandonas cuando la presión baja.',
      },
      medio: {
        meaning: 'Mantienes un nivel de orden suficiente para el día a día, con algunos puntos de mejora.',
        example: 'Llevas tu agenda al día, aunque tu escritorio o tus archivos digitales podrían estar más ordenados.',
      },
      medioAlto: {
        meaning: 'Planificas con antelación y sueles tener claros tus plazos y prioridades.',
        example: 'Organizas tu semana el domingo y rara vez se te pasa una cita.',
      },
      alto: {
        meaning: 'Tus respuestas reflejan una fuerte tendencia a planificar y mantener el orden de forma sistemática.',
        example: 'Tienes un sistema claro para tareas, documentos y citas, y sabes dónde está cada cosa.',
      },
    },
    highPhrase: 'planificas y mantienes el orden con facilidad',
    lowPhrase: 'funcionas de forma más espontánea que planificada',
    strength: {
      contributes:
        'Eficiencia, menos estrés por olvidos o prisas y capacidad para coordinar proyectos complejos.',
      leverage: [
        'Ofrécete a coordinar proyectos o eventos: tu capacidad de planificación es muy valiosa para un grupo.',
        'Diseña sistemas sencillos (plantillas, listas) que puedas reutilizar y compartir.',
        'Usa la planificación para proteger tiempo para lo importante, no solo para lo urgente.',
      ],
      situations: ['Gestión de proyectos', 'Organización de viajes y eventos', 'Periodos de mucha carga de trabajo'],
    },
    growth: {
      aspects: ['Planificar con antelación', 'Tener un único lugar para tareas y citas', 'Mantener el orden en tus espacios'],
      recommendations: [
        'Elige una sola herramienta (agenda, app o libreta) y anota en ella todas tus tareas y citas.',
        'Dedica 15 minutos cada domingo a planificar la semana siguiente.',
        'Aplica la regla de «cada cosa en su sitio» al terminar cada actividad.',
      ],
      exercise: {
        title: 'Vaciado mental',
        description:
          'Escribe en una hoja todo lo que tienes pendiente, sin filtrar. Después, clasifica cada punto en: hacer esta semana, programar más adelante o descartar.',
      },
      routine: ['Planificación semanal de 15 minutos', 'Cinco minutos de orden al terminar la jornada', 'Una única lista de tareas siempre a mano'],
    },
    plan: {
      goal: 'Planificar cada semana con antelación y no olvidar ninguna cita o plazo durante un mes.',
      weekly: [
        'Dedica 15 minutos el domingo a planificar la semana.',
        'Anota todas tus tareas y citas en una única herramienta.',
        'Dedica cinco minutos a ordenar tu espacio al terminar cada jornada.',
      ],
      lever: 'planifica en tu agenda cuándo y cómo vas a trabajarlo, con pasos concretos y fechas',
    },
  },

  apertura: {
    id: 'apertura',
    name: 'Apertura a nuevas experiencias',
    tagline: 'Curiosidad y flexibilidad',
    description:
      'Curiosidad por lo nuevo y lo diferente: actividades, ideas, culturas y puntos de vista, y disposición a revisar tus propias opiniones.',
    area: 'exploracion',
    levels: {
      bajo: {
        meaning:
          'Tus respuestas indican una preferencia por lo conocido y lo previsible. Eso aporta estabilidad, aunque puede hacer que te pierdas experiencias que podrían interesarte.',
        example: 'Cuando eliges un restaurante, prefieres repetir en uno que ya conoces antes que probar uno nuevo.',
      },
      medioBajo: {
        meaning: 'Te abres a lo nuevo de forma selectiva y prefieres hacerlo poco a poco y con cierta seguridad.',
        example: 'Pruebas una actividad nueva si te la recomienda alguien de confianza.',
      },
      medio: {
        meaning: 'Equilibras el gusto por lo conocido con el interés por descubrir cosas nuevas.',
        example: 'Disfrutas de tus rutinas, pero de vez en cuando te apetece romperlas con un viaje o una actividad diferente.',
      },
      medioAlto: {
        meaning: 'Sientes curiosidad por lo diferente y te resulta fácil adaptarte a situaciones y personas nuevas.',
        example: 'Te interesa conocer opiniones distintas a la tuya y a veces cambias de postura tras escucharlas.',
      },
      alto: {
        meaning:
          'Tus respuestas reflejan una gran curiosidad y disposición a explorar ideas, lugares y experiencias nuevas.',
        example: 'Buscas activamente probar cosas nuevas y lo desconocido te genera más interés que inquietud.',
      },
    },
    highPhrase: 'sientes curiosidad por lo nuevo y te adaptas con facilidad',
    lowPhrase: 'te sientes con más comodidad en lo conocido y lo previsible',
    strength: {
      contributes:
        'Adaptabilidad al cambio, aprendizaje continuo y capacidad para entender perspectivas diferentes.',
      leverage: [
        'Aprovecha los cambios (de puesto, de ciudad, de equipo) como oportunidades de crecimiento.',
        'Actúa como puente entre personas o grupos con visiones diferentes.',
        'Combina tu curiosidad con la constancia: profundizar en lo que descubres multiplica su valor.',
      ],
      situations: ['Entornos internacionales o diversos', 'Procesos de cambio', 'Aprendizaje de nuevas habilidades'],
    },
    growth: {
      aspects: ['Probar experiencias nuevas', 'Escuchar puntos de vista distintos', 'Ver lo desconocido como oportunidad'],
      recommendations: [
        'Introduce una novedad pequeña cada semana: un libro de otro género, un camino distinto, una comida nueva.',
        'Lee o escucha una opinión contraria a la tuya sobre un tema que te interese, con el objetivo de entenderla.',
        'Antes de rechazar una propuesta nueva, pregúntate qué podrías ganar si sale bien.',
      ],
      exercise: {
        title: 'La semana de las primeras veces',
        description:
          'Durante siete días, haz cada día algo pequeño por primera vez. Anota cómo te sentiste antes y después.',
      },
      routine: ['Una novedad pequeña cada semana', 'Una fuente de información diferente cada mes', 'Una pregunta curiosa en cada conversación'],
    },
    plan: {
      goal: 'Incorporar una experiencia nueva cada semana durante un mes.',
      weekly: [
        'Haz algo pequeño por primera vez (una ruta, una receta, una actividad).',
        'Escucha o lee una opinión distinta a la tuya intentando comprenderla.',
        'Anota qué descubriste y cómo te sentiste.',
      ],
      lever: 'prueba enfoques nuevos para trabajarlo y quédate con los que mejor funcionen',
    },
  },
}

export const LEVELS: Array<{ id: LevelId; label: string; min: number; max: number }> = [
  { id: 'bajo', label: 'Bajo', min: 0, max: 19 },
  { id: 'medioBajo', label: 'Medio-bajo', min: 20, max: 39 },
  { id: 'medio', label: 'Medio', min: 40, max: 59 },
  { id: 'medioAlto', label: 'Medio-alto', min: 60, max: 79 },
  { id: 'alto', label: 'Alto', min: 80, max: 100 },
]
