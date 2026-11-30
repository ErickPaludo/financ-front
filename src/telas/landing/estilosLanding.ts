// sx compartilhados pelos componentes da Landing.

/** Hover de cards e imagens: sobe um pouco e ganha a borda primária. */
export const estiloHover = {
  transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
  "&:hover": { transform: "translateY(-4px)", borderColor: "primary.main", boxShadow: 12 },
  "@media (prefers-reduced-motion: reduce)": { "&:hover": { transform: "none" } },
};

export const estiloTituloSecao = { fontSize: { xs: 26, md: 34 }, fontWeight: 700, textAlign: "center" } as const;

export const estiloSubtitulo = { fontSize: { xs: 22, md: 28 }, fontWeight: 700, mb: 1 };

export const estiloTextoApoio = { color: "text.secondary", fontSize: 17 };
