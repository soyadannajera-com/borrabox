import { DailyPrompt, Story, StoryFormat, StoryGenre } from '../types/storybox';

export const TODAY_PROMPT: DailyPrompt = {
  id: 'caja-del-dia-noche-01',
  dateLabel: 'Consigna abierta hoy',
  kicker: 'La Caja del Día',
  promptText: 'Empieza tu historia con: «Nadie abrió la caja hasta que cayó la noche...»',
  openingLine: 'Nadie abrió la caja hasta que cayó la noche',
  keyword: 'Cerradura',
};

export interface SeedStoryTemplate {
  id: string;
  title: string;
  body: string;
  format: StoryFormat;
  genre: StoryGenre;
  authorPenName: string;
  isDailyPrompt: boolean;
  promptId: string;
}

/**
 * Five atmospheric literary micro-stories in natural Spanish across formats and genres.
 * Every story strictly respects its format character cap (280 / 1000 / 3500).
 */
export const SEED_STORY_TEMPLATES: SeedStoryTemplate[] = [
  {
    id: 'seed_cerradura_laton',
    title: 'La cerradura de latón',
    body: 'Nadie abrió la caja hasta que cayó la noche y el reloj del vestíbulo dejó de marcar las horas impares. Había llegado sin remitente, envuelta en papel de estraza y olor a lluvia vieja.\n\nMi hermana giró la llave despacio. Adentro no había cartas ni alhajas, sino un espejo pequeño empañado desde el otro lado, como si alguien acabara de exhalar sobre el vidrio. Cuando acerqué el dedo para limpiarlo, la humedad dibujó una sola palabra con nuestra letra de la infancia: «Tarde».',
    format: 'microrrelato',
    genre: 'Terror',
    authorPenName: 'Valeria Soria',
    isDailyPrompt: true,
    promptId: TODAY_PROMPT.id,
  },
  {
    id: 'seed_inventario_adios',
    title: 'Inventario de un adiós',
    body: 'Dejaste tu taza azul junto a la ventana y un libro abierto en la página setenta. No me atrevo a cerrar ninguno de los dos: temo que el invierno entre por el hueco donde aún cabe tu voz.',
    format: 'chispa',
    genre: 'Poético',
    authorPenName: 'Mateo Alcázar',
    isDailyPrompt: false,
    promptId: '',
  },
  {
    id: 'seed_relojero_estacion',
    title: 'El relojero de la estación norte',
    body: 'Cada jueves, don Anselmo atrasaba dos minutos el reloj del andén tres. La empresa ferroviaria jamás notó el desajuste, porque el expreso de las ocho y cuarto siempre llegaba con neblina.\n\nLo hacía por una mujer de abrigo verde que corría desde la avenida con un ramo de jazmines apretado contra el pecho. Un martes de octubre ella subió al vagón con tiempo de sobra, sonrió hacia la torre de cristal y dejó un jazmín sobre el banco de madera. Desde entonces, don Anselmo volvió a poner la hora exacta, aunque todavía se detiene a escuchar los pasos en la escalera.',
    format: 'microrrelato',
    genre: 'Romance',
    authorPenName: 'Elena Quirós',
    isDailyPrompt: false,
    promptId: '',
  },
  {
    id: 'seed_frecuencia_orbita',
    title: 'Frecuencia de órbita baja',
    body: 'En la estación de relevo Calisto-4 nos pagaban por archivar transmisiones perdidas: cartas de voz que habían rebotado demasiado tiempo contra los cinturones de hielo hasta llegar con décadas de retraso.\n\nLa mayoría eran informes de carga o despedidas breves antes de un salto largo. Pero la cinta del jueves traía el murmullo inconfundible de una cocina encendida, el chasquido de una sartén y una risa grave llamando a cenar en un español antiguo, anterior al éxodo.\n\nBusqué las coordenadas de origen en el mapa estelar. El sector figuraba vacío desde hacía noventa años, reducido a polvo mineral. Aun así, guardé la grabación en la bóveda de señales vivas y dejé el canal abierto toda mi guardia. A veces, la única forma de saber que seguimos siendo humanos es guardar un sitio en la mesa para una voz que todavía viaja por lo oscuro.',
    format: 'relato_breve',
    genre: 'Ciencia Ficción',
    authorPenName: 'Tomás Ibarra',
    isDailyPrompt: false,
    promptId: '',
  },
  {
    id: 'seed_taza_tibia',
    title: 'Sobremesa en diciembre',
    body: 'Aprender a quedarse en silencio con alguien sin sentir la urgencia de llenar el aire es, tal vez, la forma más discreta de la confianza.',
    format: 'chispa',
    genre: 'Reflexión',
    authorPenName: 'Lucía Salgado',
    isDailyPrompt: false,
    promptId: '',
  },
];

export function buildPreviewStories(): Story[] {
  return SEED_STORY_TEMPLATES.map((tpl) => ({
    id: tpl.id,
    authorId: 'preview_archive',
    authorPenName: tpl.authorPenName,
    title: tpl.title,
    body: tpl.body,
    format: tpl.format,
    genre: tpl.genre,
    promptId: tpl.promptId,
    isDailyPrompt: tpl.isDailyPrompt,
    applauseCount: 0,
    commentsCount: 0,
    lastCommentId: '',
    visibility: 'public',
    createdAt: null,
    updatedAt: null,
    isLocalPreview: true,
  }));
}
