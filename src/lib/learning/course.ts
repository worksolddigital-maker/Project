/**
 * "Curso de trading": modules, lessons and quizzes. Every lesson ends with a
 * practice link into the panel, so what is read is applied on real data.
 * Educational content: it never promises results or recommends trades.
 */

export type Block =
  | { type: "p"; text: string }
  | { type: "list"; items: string[] }
  | { type: "tip"; text: string }
  | { type: "warn"; text: string }
  | { type: "example"; title: string; text: string };

export interface Question {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  body: Block[];
  practice: { href: string; label: string }[];
  quiz: Question[];
}

export interface Module {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export const COURSE: Module[] = [
  {
    id: "fundamentos",
    title: "Fundamentos do mercado",
    description: "O que é trading, o que você está negociando e como se proteger antes de começar.",
    lessons: [
      {
        id: "fundamentos-o-que-e",
        title: "O que é trading",
        minutes: 5,
        body: [
          { type: "p", text: "Trading é comprar e vender ativos buscando lucrar com a variação de preço em prazos curtos. Investir, em geral, é manter um ativo por meses ou anos pelo que ele vale ou rende." },
          {
            type: "list",
            items: [
              "Day trade: entra e sai no mesmo dia.",
              "Swing trade: mantém a posição por alguns dias ou semanas.",
              "Opções binárias: você aposta se o preço estará acima ou abaixo de um valor num prazo fixo (1, 5, 15 minutos). Acertando, recebe o payout; errando, perde o valor inteiro da entrada.",
            ],
          },
          { type: "p", text: "Em qualquer modalidade, ninguém controla o preço. O trader não ganha por prever o futuro, e sim por ter um método com vantagem pequena e repetir esse método com risco controlado." },
          { type: "warn", text: "A maioria das pessoas que começa no trading de curtíssimo prazo perde dinheiro. Comece pequeno, em conta demo, e trate os primeiros meses como estudo." },
        ],
        practice: [{ href: "/academia#consciencia", label: "Veja a matemática do payout com os seus números" }],
        quiz: [
          { q: "Em opções binárias, o que acontece quando você erra a direção?", options: ["Perde só uma parte da entrada", "Perde o valor inteiro da entrada", "Recebe o payout pela metade"], answer: 1, explain: "Na opção binária o erro custa a entrada inteira, enquanto o acerto paga o payout (menos de 100%)." },
          { q: "O que diferencia um trader consistente?", options: ["Acertar quase todas as operações", "Seguir um método com risco controlado por muito tempo", "Operar o máximo possível"], answer: 1, explain: "Consistência vem de repetir um método com vantagem pequena e perdas controladas." },
        ],
      },
      {
        id: "fundamentos-ativos",
        title: "Ativos e mercados",
        minutes: 6,
        body: [
          { type: "p", text: "Cada mercado tem ritmo, horário e motivos próprios para se mover. Conhecer o que você opera evita surpresas." },
          {
            type: "list",
            items: [
              "Ações e índice (B3): empresas brasileiras e o Ibovespa, que reflete as maiores delas. Reagem a resultados das empresas, juros e humor do exterior.",
              "Forex (moedas): pares como EUR/USD e GBP/USD. Funciona 24 horas nos dias úteis, com mais volume quando Londres e Nova York estão abertas.",
              "Cripto: Bitcoin, Ethereum e outras. Funciona 24 horas, todos os dias, e costuma variar mais que moedas tradicionais.",
              "Commodities: ouro, petróleo, cobre. Reagem a oferta, demanda global e ao dólar.",
            ],
          },
          { type: "tip", text: "Escolha 2 ou 3 ativos e estude sempre os mesmos. Você aprende o tamanho normal das velas, os horários agitados e como cada um reage a notícias." },
        ],
        practice: [
          { href: "/mercado", label: "Veja como cada mercado está agora" },
          { href: "/academia#tempos", label: "Confira as sessões no seu horário" },
        ],
        quiz: [
          { q: "Quando o forex costuma ter mais volume?", options: ["Quando Londres e Nova York estão abertas ao mesmo tempo", "No fim de semana", "Sempre à meia-noite de Brasília"], answer: 0, explain: "A sobreposição de Londres e Nova York concentra o maior volume do forex." },
          { q: "Qual mercado funciona 24 horas, todos os dias?", options: ["Ações da B3", "Cripto", "Forex"], answer: 1, explain: "Cripto não fecha. O forex fecha no fim de semana; a B3 tem pregão em horário definido." },
        ],
      },
      {
        id: "fundamentos-seguranca",
        title: "Corretoras, regulação e segurança",
        minutes: 5,
        body: [
          { type: "p", text: "Antes de depositar, confirme se a corretora é autorizada a atender clientes no Brasil. A CVM (Comissão de Valores Mobiliários) publica alertas sobre empresas que captam brasileiros sem autorização, inclusive corretoras estrangeiras de opções binárias." },
          {
            type: "list",
            items: [
              "Desconfie de promessas de ganho fixo, \"robôs infalíveis\" e sinais pagos com acerto garantido.",
              "Muitos divulgadores ganham uma parte do que os indicados perdem (afiliação). Desconfie de quem lucra com a sua perda.",
              "Use a conta demo da plataforma até seguir o seu plano sem pular etapas.",
              "Ative a autenticação em duas etapas e nunca passe senha ou código para ninguém.",
            ],
          },
          { type: "warn", text: "Se não puder sacar, ou se exigirem novos depósitos para liberar um saque, pare de depositar e procure os canais oficiais." },
        ],
        practice: [{ href: "/seguranca", label: "Revise a segurança da sua conta no painel" }],
        quiz: [
          { q: "Onde conferir se uma corretora pode atender clientes no Brasil?", options: ["Nos comentários de um vídeo", "Nos alertas e cadastros da CVM", "No anúncio da própria corretora"], answer: 1, explain: "A CVM é o órgão que autoriza e publica alertas sobre ofertas irregulares." },
          { q: "Um curso promete 90% de acerto garantido. O que isso indica?", options: ["Um método muito bom", "Um sinal de alerta", "Que é seguro depositar mais"], answer: 1, explain: "Ninguém garante acerto no mercado. Promessa de resultado é um dos sinais mais comuns de golpe." },
        ],
      },
      {
        id: "fundamentos-preco",
        title: "Como o preço se forma",
        minutes: 5,
        body: [
          { type: "p", text: "O preço sobe quando há mais gente disposta a pagar mais do que gente disposta a vender pelo preço atual, e cai no caso contrário. Toda vela é o resumo dessa disputa num intervalo de tempo." },
          {
            type: "list",
            items: [
              "Liquidez: quanto mais negócios, mais fácil entrar e sair sem distorcer o preço.",
              "Volatilidade: o tamanho dos movimentos. Volatilidade alta dá oportunidades e também erros maiores.",
              "Notícias: juros, inflação, emprego dos EUA e resultados de empresas mudam a disputa entre compradores e vendedores em segundos.",
            ],
          },
          { type: "example", title: "Exemplo", text: "Sai um dado de inflação acima do esperado nos EUA. Investidores esperam juros mais altos, compram dólar e vendem bolsa: o EUR/USD cai e os índices recuam em minutos." },
        ],
        practice: [{ href: "/mercado", label: "Veja as notícias que estão movendo o mercado" }],
        quiz: [
          { q: "O que costuma acontecer logo após uma notícia importante?", options: ["O mercado para", "Movimentos rápidos e pavios longos", "O preço sempre sobe"], answer: 1, explain: "Notícias fortes trazem volatilidade: velas grandes e pavios longos, nos dois sentidos." },
          { q: "Liquidez alta significa:", options: ["Muitos negócios, entrada e saída fáceis", "Preço parado", "Lucro garantido"], answer: 0, explain: "Liquidez é a quantidade de negócios. Ela facilita entrar e sair sem distorcer o preço." },
        ],
      },
    ],
  },
  {
    id: "velas",
    title: "Leitura de velas",
    description: "Ler cada candle e os padrões que mostram quem está no controle.",
    lessons: [
      {
        id: "velas-anatomia",
        title: "Anatomia do candle",
        minutes: 6,
        body: [
          { type: "p", text: "Cada candle mostra quatro preços de um período: abertura, máxima, mínima e fechamento. O corpo vai da abertura ao fechamento; os pavios mostram até onde o preço foi e voltou." },
          {
            type: "list",
            items: ["Corpo verde: fechou acima da abertura. Corpo vermelho: fechou abaixo.", "Corpo grande: um lado dominou o período.", "Pavio longo: um preço que o mercado testou e rejeitou."],
          },
          { type: "tip", text: "Na Academia você monta o candle mexendo nos quatro preços e o painel diz na hora o que ele significa." },
        ],
        practice: [{ href: "/academia#anatomia", label: "Monte velas em 3D na Academia" }],
        quiz: [
          { q: "Um pavio inferior longo indica que:", options: ["O preço caiu e foi rejeitado nos níveis baixos", "Ninguém negociou", "O fechamento foi a mínima"], answer: 0, explain: "O pavio inferior longo mostra que os preços baixos foram testados e rejeitados." },
          { q: "O corpo do candle vai:", options: ["Da máxima à mínima", "Da abertura ao fechamento", "Do primeiro ao último candle do dia"], answer: 1, explain: "O corpo é a distância entre abertura e fechamento; os pavios completam até máxima e mínima." },
        ],
      },
      {
        id: "velas-reversao",
        title: "Padrões de reversão",
        minutes: 7,
        body: [
          { type: "p", text: "Padrões de reversão mostram que quem controlava o movimento perdeu força. Eles só têm valor no lugar certo: depois de um movimento claro e perto de um suporte ou resistência." },
          { type: "list", items: ["Martelo e estrela cadente: rejeição forte de um lado.", "Engolfos: um candle apaga todo o anterior.", "Estrela da manhã e da tarde: movimento forte, pausa e virada em três velas."] },
          { type: "warn", text: "Um padrão sozinho, no meio do nada, é quase sorte. Espere a confirmação no candle seguinte." },
        ],
        practice: [{ href: "/academia#padroes", label: "Veja os 19 padrões em 3D" }],
        quiz: [
          { q: "Onde um martelo tem mais valor?", options: ["No meio de uma lateralização", "No fim de uma queda, perto de suporte", "Depois de uma alta longa"], answer: 1, explain: "O martelo mostra rejeição de preços baixos: faz sentido no fundo de uma queda, em suporte." },
          { q: "O que confirma um engolfo de alta?", options: ["O candle seguinte fecha acima da máxima do engolfo", "Qualquer candle verde", "O payout alto"], answer: 0, explain: "A confirmação é o preço seguir na direção do padrão, fechando acima da máxima." },
        ],
      },
      {
        id: "velas-continuacao",
        title: "Continuação e indecisão",
        minutes: 5,
        body: [
          { type: "p", text: "Nem todo candle avisa virada. Marubozus (corpo cheio, sem pavio) mostram força na direção do movimento; dojis e piões mostram equilíbrio." },
          { type: "list", items: ["Marubozu rompendo um nível: força de continuação.", "Doji depois de um movimento longo: o movimento perdeu fôlego.", "Doji no meio da lateralização: quase não diz nada."] },
          { type: "tip", text: "Pergunte sempre: depois de quê esse candle apareceu? O contexto vale mais que o formato." },
        ],
        practice: [{ href: "/academia#treino", label: "Faça o treino de reconhecimento" }],
        quiz: [
          { q: "Um marubozu de alta rompendo uma resistência sugere:", options: ["Força compradora", "Indecisão", "Reversão para baixa"], answer: 0, explain: "Corpo cheio sem pavios mostra domínio dos compradores durante todo o período." },
          { q: "Um doji no meio de um mercado lateral:", options: ["É um forte sinal de compra", "Diz pouco", "Garante reversão"], answer: 1, explain: "Sem movimento anterior para perder força, o doji em lateralização tem pouco valor." },
        ],
      },
    ],
  },
  {
    id: "analise",
    title: "Análise técnica",
    description: "Tendência, níveis, formações e tempos gráficos: onde os padrões ganham força.",
    lessons: [
      {
        id: "analise-tendencia",
        title: "Tendência e lateralização",
        minutes: 6,
        body: [
          { type: "p", text: "Tendência de alta: topos e fundos cada vez mais altos. Tendência de baixa: topos e fundos cada vez mais baixos. Lateral: o preço vai e volta entre um piso e um teto." },
          { type: "list", items: ["Em alta, prefira sinais de compra em correções.", "Em baixa, prefira sinais de venda em repiques.", "Na lateralização, opere só nos extremos ou espere o rompimento."] },
          { type: "tip", text: "Defina a tendência num tempo maior (M15 ou H1) antes de olhar o M1." },
        ],
        practice: [{ href: "/academia#conhecer", label: "Veja os desenhos de tendência na Academia" }],
        quiz: [
          { q: "Topos e fundos cada vez mais baixos indicam:", options: ["Tendência de alta", "Tendência de baixa", "Lateralização"], answer: 1, explain: "Esse é o desenho clássico da tendência de baixa." },
          { q: "Em qual tempo gráfico se define a tendência principal?", options: ["No maior que você acompanha", "Sempre no M1", "Tanto faz"], answer: 0, explain: "O tempo maior mostra a direção; o menor só ajuda a escolher o momento." },
        ],
      },
      {
        id: "analise-niveis",
        title: "Suporte e resistência",
        minutes: 6,
        body: [
          { type: "p", text: "Suporte é um preço onde a queda parou mais de uma vez; resistência é onde a alta parou. São as regiões onde os padrões de velas ganham importância." },
          { type: "list", items: ["Quanto mais vezes o nível foi respeitado, mais forte ele é.", "Níveis de tempos maiores valem mais.", "Suporte rompido costuma virar resistência, e o contrário também."] },
          { type: "example", title: "Exemplo", text: "O EUR/USD parou três vezes em 1,0850 nesta semana. Um martelo exatamente ali tem muito mais valor do que um martelo no meio do caminho." },
        ],
        practice: [{ href: "/academia#compra-venda", label: "Veja a tabela Compra × Venda" }],
        quiz: [
          { q: "O que acontece muitas vezes com um suporte rompido?", options: ["Some para sempre", "Vira resistência", "Vira tendência de alta"], answer: 1, explain: "Quem comprou ali e ficou no prejuízo tende a vender quando o preço volta ao nível." },
          { q: "Qual nível costuma ser mais forte?", options: ["Testado uma vez no M1", "Testado várias vezes no H1", "Qualquer número redondo"], answer: 1, explain: "Mais testes e tempo gráfico maior deixam o nível mais relevante." },
        ],
      },
      {
        id: "analise-formacoes",
        title: "Formações gráficas",
        minutes: 6,
        body: [
          { type: "p", text: "Formações são desenhos que o preço faz ao longo de muitas velas: topo e fundo duplo, ombro-cabeça-ombro, triângulos e bandeiras. Elas mostram onde está a linha que, rompida, confirma o movimento." },
          { type: "list", items: ["Topo e fundo duplo: confirmam no rompimento da linha do pescoço.", "Triângulos: o preço se comprime até romper para um lado.", "Bandeiras: pausa curta depois de um movimento forte."] },
          { type: "warn", text: "Rompimento que volta para dentro da formação no candle seguinte é falso. Espere o fechamento." },
        ],
        practice: [{ href: "/academia#padroes", label: "Veja as 9 formações gráficas" }],
        quiz: [
          { q: "Quando um fundo duplo é confirmado?", options: ["No segundo fundo", "No rompimento da linha do pescoço", "Quando o payout sobe"], answer: 1, explain: "A confirmação é o fechamento acima da máxima entre os dois fundos." },
          { q: "Um rompimento que volta para dentro do triângulo no candle seguinte é:", options: ["Um falso rompimento", "Uma confirmação forte", "Um martelo"], answer: 0, explain: "O preço não sustentou fora da formação: é falso rompimento." },
        ],
      },
      {
        id: "analise-tempos",
        title: "Tempos gráficos e horários",
        minutes: 5,
        body: [
          { type: "p", text: "Leia do maior para o menor: o tempo maior diz a direção e os níveis; o menor mostra o momento da entrada." },
          { type: "list", items: ["Expiração de 1 minuto: gatilho no M1, contexto no M5 e M15.", "Expiração de 5 minutos: gatilho no M5, contexto no M15 e H1.", "Evite os minutos em torno de notícias e da abertura das sessões."] },
          { type: "tip", text: "Horário muda o volume e a agitação, não a direção. Não existe \"vela da hora de Londres\" que sempre funcione." },
        ],
        practice: [{ href: "/academia#tempos", label: "Veja as sessões abertas agora" }],
        quiz: [
          { q: "Para expiração de 1 minuto, onde olhar o contexto?", options: ["Só no M1", "No M5 e no M15", "No mensal"], answer: 1, explain: "O contexto vem de tempos um pouco maiores que o da entrada." },
          { q: "O horário da sessão influencia principalmente:", options: ["A direção do preço", "O volume e a volatilidade", "O payout da corretora"], answer: 1, explain: "Sessões mudam quantos negócios acontecem e a agitação, não a direção." },
        ],
      },
    ],
  },
  {
    id: "gestao",
    title: "Gestão de banca",
    description: "Trabalhar com porcentagem, entender o payout e saber quando parar.",
    lessons: [
      {
        id: "gestao-porcentagem",
        title: "Trabalhando com porcentagem",
        minutes: 6,
        body: [
          { type: "p", text: "Em vez de entrar sempre com o mesmo valor, defina a entrada como uma porcentagem da banca. Com banca de R$ 500 e 1%, a entrada é R$ 5. Se a banca cresce para R$ 600, 1% vira R$ 6; se cai para R$ 400, vira R$ 4." },
          { type: "list", items: ["A entrada acompanha o tamanho da banca automaticamente.", "Sequências de perdas custam cada vez menos, porque as entradas diminuem.", "De 1% a 2% por operação é a faixa mais usada para controlar risco."] },
          { type: "example", title: "Sequência de 5 perdas", text: "Com 1% por operação a banca cai cerca de 4,9%. Com 10%, cai cerca de 41%. A diferença entre as duas é sobreviver ou quebrar." },
        ],
        practice: [
          { href: "/banca", label: "Defina sua entrada em % em Gerenciamento de banca" },
          { href: "/operacoes", label: "Registre uma operação em % da banca" },
        ],
        quiz: [
          { q: "Banca de R$ 800 com entrada de 2%. Qual é o valor?", options: ["R$ 8", "R$ 16", "R$ 80"], answer: 1, explain: "2% de 800 = 16." },
          { q: "Por que a gestão em % protege em sequências de perdas?", options: ["Porque a entrada diminui junto com a banca", "Porque o payout aumenta", "Porque evita perdas"], answer: 0, explain: "Cada perda reduz a banca e, com ela, a próxima entrada." },
        ],
      },
      {
        id: "gestao-payout",
        title: "Payout e ponto de equilíbrio",
        minutes: 6,
        body: [
          { type: "p", text: "Em opções binárias o acerto paga o payout (por exemplo 85%) e o erro custa 100%. Por isso, acertar metade das vezes dá prejuízo." },
          { type: "list", items: ["Payout 85%: precisa acertar cerca de 54,1% para empatar.", "Payout 80%: cerca de 55,6%.", "Payout 90%: cerca de 52,6%."] },
          { type: "tip", text: "Fórmula: acerto mínimo = 100 ÷ (1 + payout/100). O painel calcula com o seu payout médio real." },
        ],
        practice: [{ href: "/academia#consciencia", label: "Compare seu acerto com o ponto de equilíbrio" }],
        quiz: [
          { q: "Com payout de 85%, acertar 52% das operações:", options: ["Dá lucro", "Dá prejuízo no longo prazo", "Empata"], answer: 1, explain: "Com 85% é preciso acertar cerca de 54,1% para empatar." },
          { q: "Payout mais baixo exige:", options: ["Acerto maior para empatar", "Acerto menor", "O mesmo acerto"], answer: 0, explain: "Quanto menos o acerto paga, mais vezes é preciso acertar." },
        ],
      },
      {
        id: "gestao-limites",
        title: "Meta e stop do dia",
        minutes: 5,
        body: [
          { type: "p", text: "Defina antes de começar quanto aceita perder no dia (stop) e, se quiser, uma meta. Em porcentagem da banca, por exemplo stop de 5% e meta de 3%." },
          { type: "list", items: ["Bateu o stop: encerre o dia, sem exceção.", "Perdeu 3 seguidas: pause e revise.", "Bateu a meta: parar protege o resultado."] },
          { type: "warn", text: "O stop só funciona se for decidido antes. Depois de perder, toda decisão fica contaminada pela vontade de recuperar." },
        ],
        practice: [
          { href: "/banca", label: "Configure meta e stop em % da banca" },
          { href: "/monitoramento", label: "Acompanhe os limites ao vivo" },
        ],
        quiz: [
          { q: "Quando definir o stop do dia?", options: ["Depois da primeira perda", "Antes de começar a operar", "Só quando estiver perdendo muito"], answer: 1, explain: "Limites decididos antes evitam decisões emocionais durante o dia." },
          { q: "Bateu o stop diário. O que fazer?", options: ["Dobrar a entrada para recuperar", "Encerrar o dia", "Trocar de ativo"], answer: 1, explain: "O stop existe para encerrar o dia e proteger a banca." },
        ],
      },
      {
        id: "gestao-martingale",
        title: "Martingale: por que evitar",
        minutes: 4,
        body: [
          { type: "p", text: "Martingale é dobrar a entrada depois de cada perda para recuperar tudo no próximo acerto. Parece lógico, mas a conta não fecha." },
          { type: "example", title: "A conta", text: "Começando com R$ 10, cinco perdas seguidas custam R$ 310 (10+20+40+80+160). A sexta entrada seria R$ 320 para ganhar, com payout de 87%, R$ 278: ainda no prejuízo." },
          { type: "list", items: ["Sequências de 5 ou mais perdas acontecem com qualquer estratégia.", "O risco cresce rápido demais para qualquer banca.", "O painel avisa quando você aumenta o valor logo depois de uma perda."] },
        ],
        practice: [{ href: "/risco", label: "Veja seus comportamentos de risco" }],
        quiz: [
          { q: "Por que o martingale é perigoso?", options: ["O risco dobra a cada perda", "O payout cai", "Ele é proibido"], answer: 0, explain: "Cada perda dobra a próxima entrada: poucas perdas seguidas comprometem a banca." },
          { q: "Com payout abaixo de 100%, dobrar após 5 perdas:", options: ["Recupera tudo com lucro", "Pode nem recuperar o prejuízo", "Garante empate"], answer: 1, explain: "Como o acerto paga menos de 100%, a sexta entrada pode não cobrir as perdas." },
        ],
      },
    ],
  },
  {
    id: "psicologia",
    title: "Psicologia e disciplina",
    description: "Plano escrito, emoções sob controle e registro de tudo.",
    lessons: [
      {
        id: "psicologia-plano",
        title: "Seu plano de trading",
        minutes: 5,
        body: [
          { type: "p", text: "Um plano escrito responde antes de operar: o quê, quando, como entrar, quanto arriscar e quando parar. Sem plano, cada decisão vira improviso." },
          { type: "list", items: ["Ativos e horários que você opera.", "Setups aceitos (lugar + padrão + confirmação).", "Entrada em % da banca, stop e meta do dia.", "O que fazer depois de perdas seguidas."] },
          { type: "tip", text: "A Planilha já tem um modelo de plano para preencher." },
        ],
        practice: [{ href: "/planilha", label: "Preencha o modelo de plano na Planilha" }],
        quiz: [
          { q: "Quando o plano deve ser escrito?", options: ["Antes de operar", "Depois de um dia ruim", "Só quando lucrar"], answer: 0, explain: "O plano existe para decidir com a cabeça fria." },
          { q: "Qual item faz parte de um plano?", options: ["Quanto arriscar por operação", "Prever o preço de amanhã", "Uma lista de sinais pagos"], answer: 0, explain: "Risco por operação, limites e setups são a base do plano." },
        ],
      },
      {
        id: "psicologia-emocoes",
        title: "Emoções e armadilhas",
        minutes: 6,
        body: [
          { type: "list", items: ["Revanche: operar para recuperar uma perda. Costuma aumentar a perda.", "FOMO: medo de ficar de fora e entrar atrasado, sem setup.", "Excesso de confiança depois de uma sequência de ganhos.", "Aversão à perda: segurar o erro esperando voltar."] },
          { type: "p", text: "Essas reações são humanas. A defesa não é força de vontade, e sim regras simples definidas antes: limite diário, pausa depois de perdas e valor fixo em % da banca." },
          { type: "tip", text: "Registre no Diário como se sentia antes de operar. Depois de algumas semanas você vê o padrão." },
        ],
        practice: [{ href: "/diario", label: "Escreva no Diário de trading" }],
        quiz: [
          { q: "Operar para recuperar uma perda é chamado de:", options: ["Revanche", "Gestão", "Confirmação"], answer: 0, explain: "Trade de revanche é decidido pela emoção, não pelo setup." },
          { q: "A melhor defesa contra decisões emocionais é:", options: ["Regras definidas antes de operar", "Operar mais rápido", "Aumentar a entrada"], answer: 0, explain: "Regras prévias tiram a decisão do momento de emoção." },
        ],
      },
      {
        id: "psicologia-registro",
        title: "Registro e revisão",
        minutes: 5,
        body: [
          { type: "p", text: "Só melhora quem mede. Registre cada operação com o motivo da entrada e revise toda semana." },
          { type: "list", items: ["Quais setups deram resultado?", "Em que horários você erra mais?", "Seguiu o plano nos dias de prejuízo?"] },
          { type: "tip", text: "Depois de 50 ou mais operações, as Estatísticas mostram o que funciona para você por ativo, horário e estratégia." },
        ],
        practice: [
          { href: "/estatisticas", label: "Veja suas estatísticas" },
          { href: "/relatorios", label: "Gere o relatório da semana" },
        ],
        quiz: [
          { q: "Com quantas operações as estatísticas começam a dizer algo?", options: ["5", "50 ou mais", "1"], answer: 1, explain: "Poucas operações têm muito acaso; amostras maiores mostram o padrão." },
          { q: "O que registrar em cada operação?", options: ["O motivo da entrada", "Só o lucro", "Nada"], answer: 0, explain: "O motivo permite descobrir quais setups funcionam." },
        ],
      },
    ],
  },
  {
    id: "rotina",
    title: "Rotina do trader",
    description: "Antes, durante e depois do pregão, e onde continuar aprendendo.",
    lessons: [
      {
        id: "rotina-antes",
        title: "Antes de operar",
        minutes: 4,
        body: [
          { type: "list", items: ["Veja as notícias e a agenda do dia.", "Marque os níveis do dia anterior no M15 e no H1.", "Confira a sua banca e os limites do dia.", "Coloque uma música de foco e feche distrações."] },
          { type: "tip", text: "Mercado ao vivo mostra o que está movendo cada ativo e as manchetes ligadas a cada movimento." },
        ],
        practice: [{ href: "/mercado", label: "Abra o Mercado ao vivo" }],
        quiz: [
          { q: "Qual destes faz parte da preparação?", options: ["Marcar os níveis do dia anterior", "Abrir a primeira operação", "Aumentar a entrada"], answer: 0, explain: "Níveis marcados antes evitam decidir no impulso." },
          { q: "Por que ver as notícias antes?", options: ["Para evitar operar no meio de um anúncio forte", "Para prever o preço", "Não faz diferença"], answer: 0, explain: "Anúncios fortes trazem movimentos bruscos; saber o horário ajuda a evitá-los." },
        ],
      },
      {
        id: "rotina-durante",
        title: "Durante a sessão",
        minutes: 4,
        body: [
          { type: "list", items: ["Antes de cada entrada, passe pelo checklist.", "Registre a operação na hora, com o motivo.", "Acompanhe os limites no Monitoramento.", "Bateu um limite: encerre."] },
          { type: "warn", text: "Se você se pegar operando fora do plano, pare. Uma pausa de 15 minutos custa menos que uma sequência de revanche." },
        ],
        practice: [
          { href: "/academia#consciencia", label: "Use o checklist antes de cada entrada" },
          { href: "/monitoramento", label: "Acompanhe a sessão ao vivo" },
        ],
        quiz: [
          { q: "Quando registrar a operação?", options: ["Na hora", "No fim do mês", "Só as que deram lucro"], answer: 0, explain: "Registrar na hora garante que o motivo e o contexto não se percam." },
          { q: "Percebeu que saiu do plano. O que fazer?", options: ["Pausar", "Dobrar a entrada", "Trocar de corretora"], answer: 0, explain: "A pausa interrompe a sequência de decisões emocionais." },
        ],
      },
      {
        id: "rotina-depois",
        title: "Depois e no fim de semana",
        minutes: 4,
        body: [
          { type: "list", items: ["Escreva no Diário o que deu certo e o que errou.", "Uma vez por semana, revise as estatísticas e o relatório.", "Ajuste o plano com base nos dados, não na lembrança do último trade."] },
        ],
        practice: [{ href: "/diario", label: "Faça a revisão do dia no Diário" }],
        quiz: [
          { q: "Ajustes no plano devem se basear em:", options: ["Dados de várias semanas", "No último trade", "Em palpites"], answer: 0, explain: "Uma operação isolada é acaso; os dados de várias semanas mostram o padrão." },
          { q: "Com que frequência revisar as estatísticas?", options: ["Toda semana", "Nunca", "A cada operação"], answer: 0, explain: "A revisão semanal equilibra amostra suficiente e correção rápida." },
        ],
      },
      {
        id: "rotina-continuar",
        title: "Continuar aprendendo",
        minutes: 3,
        body: [
          { type: "p", text: "Acompanhe quem explica o mercado e mostra o raciocínio, não quem vende resultado. Em Canais e lives estão canais de corretoras, research e educadores de análise técnica." },
          { type: "tip", text: "Assista a lives de mercado como estudo: anote os níveis que o analista marca e compare com o que o preço fez depois." },
        ],
        practice: [{ href: "/canais", label: "Abra Canais e lives" }],
        quiz: [
          { q: "Que tipo de conteúdo vale acompanhar?", options: ["Quem explica o raciocínio", "Quem promete ganho garantido", "Quem vende sinais com 95% de acerto"], answer: 0, explain: "Raciocínio explicado ensina; promessa de resultado é sinal de alerta." },
          { q: "Como assistir a uma live de mercado como estudo?", options: ["Anotando os níveis e conferindo depois", "Copiando as entradas sem entender", "Aumentando a entrada durante a live"], answer: 0, explain: "Anotar e conferir transforma a live em treino de leitura." },
        ],
      },
    ],
  },
];

export const ALL_LESSONS = COURSE.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleId: m.id, moduleTitle: m.title })));
export const LESSON_IDS = new Set(ALL_LESSONS.map((l) => l.id));
export const findLesson = (id: string) => ALL_LESSONS.find((l) => l.id === id);

export interface LessonProgress {
  completedAt: string;
  score: number | null;
}
export type CourseProgress = Record<string, LessonProgress>;

/** Next lesson to study: the first one not completed (or null when all are done). */
export const nextLesson = (progress: CourseProgress) => ALL_LESSONS.find((l) => !progress[l.id]) ?? null;
