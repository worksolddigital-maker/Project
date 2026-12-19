/* Conteúdo dinâmico do site (textos usados por scripts). */
window.CONTENT = {
  rotator: ["no aeroporto", "no hotel", "no restaurante", "no metrô", "nas compras", "na imigração"],

  // Palavras que flutuam em 3D ao redor do globo
  words: [
    "Hello!", "Check-in", "Boarding pass", "Gate 25", "Thank you!", "Excuse me",
    "Where is…?", "The check, please", "Welcome", "Departures", "Can I help you?",
    "Window seat", "Good morning", "Nice to meet you"
  ],

  quiz: [
    {
      q: "No check-in, o atendente pergunta: “Window or aisle?”. O que ele quer saber?",
      a: ["Se você prefere janela ou corredor", "Se você vai despachar mala", "Se você quer refeição a bordo"],
      c: 0,
      tip: "Window = janela · Aisle = corredor."
    },
    {
      q: "Na imigração: “What's the purpose of your visit?”. Qual a melhor resposta?",
      a: ["Ten days.", "Tourism. I'm on vacation.", "At the hotel."],
      c: 1,
      tip: "Purpose = motivo. Tourism / vacation = turismo, férias."
    },
    {
      q: "Você terminou o jantar e quer a conta. O que você diz?",
      a: ["Can I see the menu again?", "Where is the restroom?", "Could we have the check, please?"],
      c: 2,
      tip: "Check (EUA) ou bill (Reino Unido) = a conta."
    },
    {
      q: "Para pedir direção na rua, qual frase funciona?",
      a: ["Excuse me, how do I get to the subway?", "Excuse me, how much is the subway?", "Excuse me, I like the subway."],
      c: 0,
      tip: "How do I get to…? = Como eu chego a…?"
    },
    {
      q: "O aviso diz: “Your flight is now boarding at gate 25”. O que está acontecendo?",
      a: ["Seu voo foi cancelado", "Seu voo está embarcando no portão 25", "Seu voo atrasou 25 minutos"],
      c: 1,
      tip: "Boarding = embarcando · Gate = portão."
    }
  ],

  quizResults: [
    { min: 0, title: "Primeira classe de aprendizado", text: "Você está no começo da jornada — e esse é exatamente o ponto de partida do curso. Do zero, com calma e no seu ritmo." },
    { min: 3, title: "Quase pronto para decolar", text: "Você já reconhece bastante coisa. Com os módulos práticos, vai transformar esse conhecimento em confiança para falar." },
    { min: 5, title: "Cartão de embarque aprovado", text: "Mandou bem! O curso vai consolidar o vocabulário e as expressões para você se comunicar com naturalidade em qualquer situação." }
  ]
};
