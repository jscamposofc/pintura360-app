import "server-only";
import Stripe from "stripe";

// Instância do SDK do Stripe — modo de teste enquanto STRIPE_SECRET_KEY
// apontar para a conta de sandbox da Pintura360 (sk_test_...).
//
// Construção preguiçosa de propósito: o Next.js avalia este módulo ao
// recolher a configuração de rotas em build (ex.: /api/webhooks/stripe),
// mesmo sem nenhum pedido real acontecer. O construtor do Stripe lança erro
// se a chave estiver vazia — se isso acontecesse aqui no carregamento do
// módulo, o build falharia sempre que STRIPE_SECRET_KEY não estivesse
// configurada (ex.: antes de a variável existir na Vercel), mesmo que
// ninguém chegue a usar o Stripe de facto.
let instancia: Stripe | null = null;
function obterInstancia(): Stripe {
  if (!instancia) {
    instancia = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
      apiVersion: "2026-11-18.endive",
    });
  }
  return instancia;
}

export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_alvo, propriedade, recetor) {
    return Reflect.get(obterInstancia(), propriedade, recetor);
  },
});
