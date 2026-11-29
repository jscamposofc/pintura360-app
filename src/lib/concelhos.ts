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
  Porto: [
    "Amarante", "Baião", "Felgueiras", "Gondomar", "Lousada", "Maia", "Marco de Canaveses", "Matosinhos",
    "Paços de Ferreira", "Paredes", "Penafiel", "Porto", "Póvoa de Varzim", "Santo Tirso", "Trofa",
    "Valongo", "Vila do Conde", "Vila Nova de Gaia",
  ],
};
export const DISTRITOS = [...Object.keys(CONCELHOS_POR_DISTRITO), "Outro"];
