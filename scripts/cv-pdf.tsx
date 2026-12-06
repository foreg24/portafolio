/**
 * Genera public/cv-jesus-forero.pdf desde src/content.ts (lo mismo que muestra /cv).
 * Se ejecuta antes de cada build (npm run build → prebuild) o con `npm run cv:pdf`.
 *
 * Pensado para reclutadores y sistemas ATS: tamaño carta, una sola columna, texto real
 * (Helvetica), sin colores fuertes y con las URL escritas completas.
 */
import { Document, Link, Page, StyleSheet, Text, View, renderToFile } from "@react-pdf/renderer";
import path from "node:path";
import { cv, isPending, projects, publicEmail, skills, type CvItem } from "../src/content";

const OUT = path.join(process.cwd(), "public", "cv-jesus-forero.pdf");

/** En el PDF nunca se publica un marcador "[COMPLETAR: …]". */
const clean = (t?: string) => (t ? t.replace(/\s*\[COMPLETAR[^\]]*\]/g, "").trim() : "");
const shortUrl = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

const s = StyleSheet.create({
  page: { paddingVertical: 34, paddingHorizontal: 44, fontFamily: "Helvetica", fontSize: 9.3, color: "#111", lineHeight: 1.32 },
  name: { fontFamily: "Helvetica-Bold", fontSize: 19, letterSpacing: -0.2, lineHeight: 1.15 },
  role: { marginTop: 4, fontSize: 10.5, color: "#333" },
  links: { marginTop: 4, fontSize: 9.2, color: "#333" },
  link: { color: "#111", textDecoration: "none" },
  section: { marginTop: 10 },
  h2: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#111",
    paddingBottom: 3,
    borderBottomWidth: 0.6,
    borderBottomColor: "#999",
    marginBottom: 5,
  },
  item: { marginBottom: 4.5 },
  title: { fontFamily: "Helvetica-Bold", fontSize: 9.8 },
  meta: { color: "#444", fontSize: 8.9 },
  text: { marginTop: 1.5 },
  small: { color: "#444", fontSize: 8.5, marginTop: 0.5 },
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      {/* Un título nunca queda solo al final de la página */}
      <Text style={s.h2} minPresenceAhead={48}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Item({ item }: { item: CvItem }) {
  const meta = clean([item.organization, item.period].filter(Boolean).join(" · "));
  return (
    <View style={s.item} wrap={false}>
      <Text style={s.title}>{clean(item.title)}</Text>
      {meta ? <Text style={s.meta}>{meta}</Text> : null}
      {item.description ? <Text style={s.text}>{clean(item.description)}</Text> : null}
      {item.url ? <Text style={s.small}>{shortUrl(item.url)}</Text> : null}
    </View>
  );
}

function CvDocument() {
  const email = publicEmail(cv.email);
  const contacts = [
    ...cv.links.map((l) => ({ label: shortUrl(l.href), href: l.href })),
    ...(cv.portfolio ? [{ label: shortUrl(cv.portfolio), href: cv.portfolio }] : []),
    ...(email ? [{ label: email, href: `mailto:${email}` }] : []),
  ];
  return (
    <Document title={`Hoja de vida · ${cv.name}`} author={cv.name} subject="Hoja de vida" language="es">
      <Page size="LETTER" style={s.page}>
        <Text style={s.name}>{cv.name}</Text>
        <Text style={s.role}>
          {cv.role} · {cv.location}
        </Text>
        <Text style={s.links}>
          {contacts.map((c, i) => (
            <Text key={c.href}>
              {i > 0 ? "  ·  " : ""}
              <Link src={c.href} style={s.link}>
                {c.label}
              </Link>
            </Text>
          ))}
        </Text>

        <Section title="Perfil">
          <Text>{clean(cv.profile)}</Text>
        </Section>

        <Section title="Experiencia">
          {cv.experience.map((it) => (
            <Item key={it.title + it.organization} item={it} />
          ))}
        </Section>

        <Section title="Educación">
          {cv.education.map((it) => (
            <Item key={it.title} item={it} />
          ))}
        </Section>

        <Section title="Proyectos">
          {projects.map((p) => (
            <View key={p.slug} style={s.item} wrap={false}>
              <Text style={s.title}>
                {p.name} · {p.year}
              </Text>
              {p.note ? <Text style={s.meta}>{p.note}</Text> : null}
              <Text style={s.text}>{p.description}</Text>
              <Text style={s.small}>
                {[p.tags.join(" · "), ...p.links.map((l) => shortUrl(l.href))].join("   |   ")}
              </Text>
            </View>
          ))}
          {cv.extraProjects.map((it) => (
            <Item key={it.title} item={it} />
          ))}
        </Section>

        <Section title="Logros y eventos">
          {cv.achievements.map((it) => (
            <Item key={it.title} item={it} />
          ))}
        </Section>

        <Section title="Cursos">
          {cv.courses.map((it) => (
            <Item key={it.title} item={it} />
          ))}
        </Section>

        <Section title="Idiomas">
          {cv.languages.map((l) => (
            <Text key={l.title}>
              <Text style={s.title}>{l.title}</Text> · {l.description}
            </Text>
          ))}
        </Section>

        <Section title="Habilidades">
          {skills.map((k) => (
            <Text key={k.area}>
              <Text style={s.title}>{k.area}:</Text> {k.tools.join(" · ")}
            </Text>
          ))}
          <Text>
            <Text style={s.title}>Otras:</Text> {cv.extraSkills.join(" · ")}
          </Text>
        </Section>

        <Section title="Referencias">
          <Text>{cv.references}</Text>
        </Section>
      </Page>
    </Document>
  );
}

// Comprobación: no se publica ningún marcador
const all = JSON.stringify(cv);
if (isPending(all)) console.warn("cv-pdf: hay marcadores [COMPLETAR] en content.ts (se omiten en el PDF).");

renderToFile(<CvDocument />, OUT).then(() => console.log(`cv-pdf: ${path.relative(process.cwd(), OUT)}`));
