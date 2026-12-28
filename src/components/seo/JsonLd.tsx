interface JsonLdProps {
  data: Record<string, unknown>;
}

/**
 * Server-safe JSON-LD script emitter escaping `<` to prevent HTML breakout.
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  );
}
