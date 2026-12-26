/** Solo pares con contenido y alcance propios, nunca el producto cartesiano de plataformas. */
export const rutasMigracion = {
  "/services/migraciones/wordpress-a-astro": { es: "/servicios/migraciones/wordpress-a-astro", en: "/services/migraciones/wordpress-to-astro" },
  "/services/migraciones/framer-a-astro": { es: "/servicios/migraciones/framer-a-astro", en: "/services/migraciones/framer-to-astro" },
  "/services/migraciones/wordpress-a-nextjs": { es: "/servicios/migraciones/wordpress-a-nextjs", en: "/services/migraciones/wordpress-to-nextjs" },
} as const;

export type RutaMigracion = keyof typeof rutasMigracion;
export const clavesMigracion = Object.keys(rutasMigracion) as RutaMigracion[];
export const rutaWordPressAstro: RutaMigracion = "/services/migraciones/wordpress-a-astro";
