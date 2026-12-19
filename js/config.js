/*
 * Configuração — JC English Journey
 * ------------------------------------------------------------
 * supabase.url / anonKey: projeto "jc-english-journey" (região São Paulo).
 *   A chave anon é pública por natureza: a proteção está nas regras RLS
 *   e nas funções do banco (visitante só envia; só a equipe lê).
 * Os valores de preço, link de pagamento, WhatsApp e aviso do topo podem
 * ser trocados direto no Supabase (tabela site_settings), sem mexer no código.
 */
window.SITE_CONFIG = {
  checkoutUrl: "https://pay.kiwify.com.br/tyazYQK",
  instagram: "https://www.instagram.com/teachercrisactivities/",
  // Reels: nos cards o vídeo sempre toca sem som e em loop. Ao clicar, o vídeo completo
  // abre com som (true) ou também sem som, com o botão de áudio no player (false).
  reelSound: true,
  supabase: {
    url: "https://cfweqwqkborxvbkisdci.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNmd2Vxd3FrYm9yeHZia2lzZGNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NTE0MDYsImV4cCI6MjExMzIyNzQwNn0.OH9cu8e4CmORp9TjWDRulG3BgYLAcxeDsSLVzksxNDI",
    sdk: "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"
  }
};
