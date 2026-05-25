export const colores = {
  primario: "#A10606",
  primarioOscuro: "#7F0505",
  fondo: "#F4F6F9",
  superficie: "#FFFFFF",
  texto: "#111827",
  textoSecundario: "#6B7280",
  borde: "#E5E7EB",
  exito: "#166534",
  exitoSuave: "#DCFCE7",
  advertencia: "#92400E",
  advertenciaSuave: "#FEF3C7",
  error: "#991B1B",
  errorSuave: "#FEE2E2",
  info: "#1D4ED8",
  infoSuave: "#DBEAFE",
  morado: "#6B21A8",
  moradoSuave: "#F3E8FF",
  rosa: "#9F1239",
  rosaSuave: "#FFE4E6",
  grisSuave: "#F9FAFB",
  sombra: "#000000",
};

export const espaciado = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radios = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const tipografia = {
  titulo: 28,
  subtitulo: 20,
  cuerpo: 15,
  nota: 12,
};

export const sombras = {
  tarjeta: {
    shadowColor: colores.sombra,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  flotante: {
    shadowColor: colores.sombra,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
};
