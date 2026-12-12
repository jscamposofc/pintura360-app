// Confere os primeiros bytes de um ficheiro contra o tipo declarado pelo
// cliente — o Content-Type de um upload multipart é sempre controlável por
// quem envia o pedido, por isso nunca chega sozinho como validação.
//
// Cobertura: só os tipos com assinatura simples e inequívoca (PDF/PNG/JPEG).
// Tipos sem assinatura conhecida aqui devolvem true (não bloqueiam) — ver
// nota nos pontos de uso sobre a cobertura parcial (ex.: WEBP/HEIC/HEIF).
type Verificador = (bytes: Uint8Array) => boolean;

const ASSINATURAS: Record<string, Verificador> = {
  "application/pdf": (b) => b.length >= 5 && String.fromCharCode(...b.slice(0, 5)) === "%PDF-",
  "image/png": (b) =>
    b.length >= 8 &&
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a,
  "image/jpeg": (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
};

export function conteudoCorrespondeAoTipo(bytes: Uint8Array, tipoDeclarado: string): boolean {
  const verificar = ASSINATURAS[tipoDeclarado];
  if (!verificar) return true;
  return verificar(bytes);
}
