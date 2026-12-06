// Concelhos por distrito (zonas onde a Pintura360 opera).
export const CONCELHOS_POR_DISTRITO: Record<string, string[]> = {
  Lisboa: [
    "Alenquer", "Amadora", "Arruda dos Vinhos", "Azambuja", "Cadaval", "Cascais", "Lisboa", "Loures",
    "Lourinhã", "Mafra", "Odivelas", "Oeiras", "Sintra", "Sobral de Monte Agraço", "Torres Vedras",
    "Vila Franca de Xira",
  ],
  Setúbal: [
    "Alcácer do Sal", "Alcochete", "Almada", "Barreiro", "Grândola", "Moita", "Montijo", "Palmela",
    "Santiago do Cacém", "Seixal", "Sesimbra", "Setúbal", "Sines",
  ],
};
export const DISTRITOS = [...Object.keys(CONCELHOS_POR_DISTRITO), "Outro"];
