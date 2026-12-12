/** Pedido para IA externa: direto, em tópicos, cobrindo tudo o que precisa ser testado. */
export const PEDIDO_IA_TITULO = "Pedido para revisão por IA (copie e cole junto com este PDF)";
export const PEDIDO_IA_INTRO =
  "Teste a compatibilidade e o desempenho deste orçamento de PC peça por peça e responda de forma direta, em tópicos:";
export const PEDIDO_IA_ITENS = [
  "Compatibilidade: socket e chipset da placa-mãe com o processador (e a versão de BIOS necessária), tipo/velocidade/capacidade de memória aceitos, slots M.2 e SATA para o armazenamento.",
  "Energia: some o consumo do processador, da placa de vídeo e do resto do sistema; diga se a potência da fonte tem folga de 30 a 40%, se a certificação e a qualidade são adequadas e se ela tem os conectores necessários (CPU 8 pinos, PCIe 8 pinos ou 12VHPWR).",
  "Espaço e refrigeração: comprimento da placa de vídeo e altura do cooler no gabinete, formato da placa-mãe (ATX, mATX, ITX), espaço para radiador e ventilação; o cooler dá conta do TDP do processador?",
  "Desempenho e gargalos: mesmo que tudo seja compatível, avise se alguma peça vai limitar as outras ou deixar o PC travando, lento ou com poucos FPS (processador fraco para a placa de vídeo ou o contrário, pouca memória RAM, HD no lugar de SSD, fonte ou refrigeração no limite) para o uso e a resolução informados, e diga o que trocar.",
  "Faltando ou sobrando: peças essenciais ausentes, itens desnecessários e onde economizar sem perder desempenho.",
];
export const PEDIDO_IA_FECHO =
  'Comece com um veredito curto, em uma destas formas: "Tudo compatível e equilibrado", "Tudo compatível, mas com gargalo em: ..." ou "Incompatível: ...". Separe o que está CONFIRMADO do que eu PRECISO VERIFICAR, não presuma dados que não estão no PDF e cite as especificações oficiais a conferir antes da compra.';
/** Resumo em uma frase do que a IA faz com o pedido (usado no site, FAQ, Sobre e Atlas). */
export const PEDIDO_IA_RESUMO =
  "O pedido faz a IA testar a compatibilidade (socket, memória, energia, espaço) e alertar gargalos: se tudo for compatível, ela confirma isso, mas avisa quando alguma peça vai deixar o PC travando ou lento e diz o que trocar.";
export const EXTERNAL_AI_PROMPT = [
  PEDIDO_IA_INTRO,
  ...PEDIDO_IA_ITENS.map((t, n) => `${n + 1}. ${t}`),
  PEDIDO_IA_FECHO,
].join("\n");
/** Aviso curto que vai no PDF/TXT (a explicação completa fica no FAQ). */
export const AVISO_IA_PDF =
  "Peças marcadas como “Analisar com IA” devem ser revisadas por uma IA externa com o pedido no final deste documento: ela testa compatibilidade, energia e espaço e alerta gargalos. Confirme as especificações oficiais antes de comprar. Mais detalhes: página FAQ do PC Orçamento.";
export const EXTERNAL_AI_GUIDANCE =
  "‘Analisar com IA’ apenas marca o componente no PDF para revisão em uma inteligência artificial fora deste site. Exporte o PDF, anexe-o à IA que você escolher e envie o pedido de revisão abaixo. O site e o Atlas não analisam o arquivo nem aprovam a compra. Só prossiga após esclarecer incompatibilidades e dados faltantes e conferir as especificações oficiais: a resposta de uma IA pode conter erros. Ao anexar o PDF fora do site, seus dados passam a ser tratados pelo serviço escolhido; revise o arquivo antes de enviá-lo. " +
  PEDIDO_IA_RESUMO;

export const HELP_TOPICS = [
  "Tudo",
  "Primeiros passos",
  "Orçamentos",
  "Exportação",
  "Histórico",
  "Montagem",
  "Privacidade",
  "Hardware",
  "Uso e cuidados",
] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];
export interface HelpQuestion {
  keywords: string[];
  topic: Exclude<HelpTopic, "Tudo">;
  q: string;
  a: string;
}
export const HELP_QUESTIONS: HelpQuestion[] = [
  {
    keywords: ["comecar", "inicio", "adicionar", "linha", "orcamento", "funciona", "ajuda"],
    topic: "Orçamentos",
    q: "Como começo meu orçamento?",
    a: "No Início, clique em Adicionar Linha. Preencha categoria, marca, modelo, compatibilidade, loja e quantidade. Informe o valor unitário, selecione os componentes e use Confirmar e enviar para Detalhes. O total considera valor × quantidade.",
  },
  {
    keywords: [
      "pdf",
      "exportar",
      "exportacao",
      "baixar",
      "txt",
      "gerar texto",
      "gerar orcamento",
      "copiar",
    ],
    topic: "Exportação",
    q: "Como baixar um PDF ou gerar um texto?",
    a: "Marque os componentes e use a barra Exportar (no Início, em Detalhes, no Histórico e em Notas): escolha o formato PDF ou TXT, depois clique em Visualizar para ver antes ou em Baixar PDF / Baixar TXT para salvar direto. O ícone de copiar copia o texto para colar onde quiser. O PDF traz resumo, cada peça em um cartão, avisos de compatibilidade, o total e os créditos.",
  },
  {
    keywords: [
      "erro",
      "obrigatorio",
      "nao consigo",
      "nao funciona",
      "confirmar",
      "invalido",
      "selecionar",
      "marcar",
      "desmarcar",
    ],
    topic: "Orçamentos",
    q: "Por que não consigo confirmar os itens?",
    a: "Marque pelo menos um componente e confira os campos obrigatórios: categoria, marca, modelo, compatibilidade, loja e quantidade. Campos inválidos serão sinalizados. Confira também os valores antes de confirmar.",
  },
  {
    keywords: ["recuperar", "restaurar", "historico", "antigo", "proposta antiga"],
    topic: "Histórico",
    q: "Como recuperar uma proposta antiga?",
    a: "Abra Histórico, escolha um orçamento e clique em Recuperar. Confirme a substituição dos componentes atuais. A recuperação aceita apenas uma proposta por vez; os componentes retornam desmarcados ao Início.",
  },
  {
    keywords: [
      "dados",
      "salvos",
      "salvar",
      "privacidade",
      "seguro",
      "navegador",
      "armazenado",
      "conversa",
      "sincronizar",
    ],
    topic: "Privacidade",
    q: "Onde ficam meus orçamentos e minhas conversas?",
    a: "Com conta, orçamentos, histórico, notas e esta conversa ficam salvos na sua conta (banco de dados Supabase) e aparecem em qualquer aparelho em que você entrar. Sem conta, o orçamento vale só enquanto a aba estiver aberta, e histórico e notas pedem login. Só você vê seus dados. Detalhes na página Política de dados. O assistente responde com textos do próprio site, sem enviar suas perguntas a serviços de IA.",
  },
  {
    keywords: [
      "compativel",
      "compatibilidade",
      "socket",
      "chipset",
      "analisar com ia",
      "automaticamente",
      "inteligencia artificial",
      "posso comprar",
      "ia externa",
      "pedido para ia",
      "revisao",
      "antes de comprar",
    ],
    topic: "Montagem",
    q: "Como usar Analisar com IA no PDF antes de comprar?",
    a: `${EXTERNAL_AI_GUIDANCE} Pedido para enviar junto ao PDF: ${EXTERNAL_AI_PROMPT}`,
  },
  {
    keywords: ["limite", "maximo", "teto", "saldo", "excedente", "total", "quantidade", "preco"],
    topic: "Orçamentos",
    q: "Como acompanhar o limite de investimento?",
    a: "Preencha Orçamento Máximo no Início. O resumo mostra total, saldo, excedente e uso do orçamento em tempo real. Cada peça aceita até R$ 99.999,99, o orçamento até R$ 999.999,99 e a quantidade até 99.",
  },
  {
    keywords: ["nota", "notas", "anotacao", "anotacoes", "caracteres"],
    topic: "Orçamentos",
    q: "Como usar as notas?",
    a: "A página Notas salva automaticamente seu texto na sua conta (precisa entrar). O contador mostra quantos caracteres você usou (limite de 4.000) e fica em destaque perto do fim. Você pode pré-visualizar e baixar o PDF, baixar TXT ou copiar o texto.",
  },
  {
    keywords: ["escolher", "pecas", "componentes", "montagem", "montar", "gamer", "trabalho"],
    topic: "Montagem",
    q: "Por onde começar a escolher as peças?",
    a: "Defina o uso do computador e o orçamento antes das peças. Escolha processador e placa-mãe compatíveis, depois memória, armazenamento, placa de vídeo, fonte e gabinete. Reserve parte do valor para frete e periféricos.",
  },
  {
    topic: "Hardware",
    q: "Como escolher a fonte?",
    a: "Confira o consumo indicado pelos fabricantes da CPU e GPU, reserve margem de potência e verifique conectores e proteções. A certificação de eficiência sozinha não garante qualidade. Sem os modelos exatos, não é possível confirmar a potência adequada.",
    keywords: ["fonte", "psu", "watts", "watt", "80 plus"],
  },
  {
    topic: "Hardware",
    q: "DDR4 ou DDR5: qual memória usar?",
    a: "DDR4 e DDR5 não são intercambiáveis. Confira o tipo aceito pela placa-mãe e pelo processador, capacidade máxima, frequência suportada e lista de módulos testados pelo fabricante. Kits de dois módulos podem permitir dual channel; siga a posição dos slots no manual.",
    keywords: ["ram", "ddr4", "ddr5", "memoria", "dual channel"],
  },
  {
    topic: "Hardware",
    q: "Qual a diferença entre SSD SATA, NVMe e HDD?",
    a: "SSD oferece mais agilidade que HDD para sistema e programas. SATA e NVMe são interfaces diferentes; M.2 é um formato e não garante suporte a todas elas. Confira interface, tamanho e slots no manual da placa-mãe. Escolha a capacidade conforme seus arquivos e mantenha uma cópia de segurança.",
    keywords: ["ssd", "hdd", "armazenamento", "nvme", "sata", "m 2"],
  },
  {
    topic: "Hardware",
    q: "Como escolher processador e placa-mãe?",
    a: "Confira socket, chipset, lista de processadores suportados e versão mínima de BIOS no fabricante da placa-mãe. Socket igual não garante suporte. Considere o uso desejado e verifique se o processador tem vídeo integrado quando não houver placa de vídeo dedicada.",
    keywords: ["processador", "cpu", "placa mae", "bios", "ryzen", "intel"],
  },
  {
    topic: "Hardware",
    q: "Como escolher a placa de vídeo?",
    a: "Considere jogos ou programas utilizados, resolução do monitor e orçamento. Confira comprimento e espessura no gabinete, consumo, conectores da fonte e saídas de vídeo. Compare testes do modelo exato; quantidade de memória de vídeo sozinha não define desempenho.",
    keywords: ["gpu", "placa de video", "vram", "rtx", "radeon", "fps"],
  },
  {
    topic: "Hardware",
    q: "Como escolher gabinete e cooler?",
    a: "Confira formato da placa-mãe (ATX, micro-ATX ou Mini-ITX), comprimento da GPU, altura do cooler e espaço para radiador. O cooler deve suportar o socket e a carga térmica da CPU. Mantenha entradas e saídas de ar desobstruídas.",
    keywords: ["gabinete", "cooler", "resfriamento", "radiador", "atx", "ventoinha"],
  },
  {
    topic: "Hardware",
    q: "Como escolher monitor e periféricos?",
    a: "Para o monitor, compare resolução, taxa de atualização e entradas com as saídas da GPU. Teclado, mouse, áudio e rede dependem do uso e das conexões disponíveis. Inclua esses itens, cabos e frete no orçamento; confira se precisa de Wi-Fi ou Bluetooth.",
    keywords: ["monitor", "perifericos", "teclado", "mouse", "wifi", "wi fi", "bluetooth", "hz"],
  },
  {
    topic: "Montagem",
    q: "Como equilibrar um PC para jogos ou trabalho?",
    a: "Defina os programas, jogos e resolução desejados antes de distribuir o orçamento. Jogos podem exigir mais GPU; edição, renderização e outras tarefas variam conforme o programa. Compare requisitos e testes reais, sem concentrar todo o valor em uma peça. O Atlas não calcula desempenho ou gargalos de uma configuração específica.",
    keywords: [
      "gargalo",
      "desempenho",
      "renderizacao",
      "edicao",
      "equilibrar",
      "jogos",
      "programas",
    ],
  },
  {
    topic: "Orçamentos",
    q: "Como duplicar ou excluir uma linha?",
    a: "Use o ícone de copiar na linha para duplicar os dados; a cópia começa desmarcada. O X exclui aquela linha após confirmação. Excluir Selecionados remove somente as linhas marcadas; Limpar Tudo apaga todas as linhas do editor após confirmação.",
    keywords: [
      "duplicar",
      "duplicacao",
      "excluir linha",
      "limpar tabela",
      "limpar tudo",
      "apagar componente",
    ],
  },
  {
    topic: "Orçamentos",
    q: "O que significam prioridade, status e garantia?",
    a: "Prioridade organiza o que comprar primeiro. Status e Data Compra registram seu acompanhamento; Garantia guarda a informação fornecida pela loja ou fabricante. Esses campos são anotações: não comprovam compra ou garantia e não consultam lojas.",
    keywords: ["prioridade", "status", "garantia", "data compra", "comprado", "pendente"],
  },
  {
    topic: "Orçamentos",
    q: "Qual a diferença entre Compatibilidade e Compatível?",
    a: "Compatibilidade guarda a especificação que você informa, como socket ou tipo de memória; o site usa esse texto para a verificação básica (Atenção, Conferir, Ok). Compatível? registra sua avaliação: Sim, Não ou Analisar com IA. Marcar Sim tem prioridade sobre os avisos automáticos. Analisar com IA marca o PDF para você pedir revisão a uma IA externa.",
    keywords: ["diferenca entre compatibilidade", "campo compativel", "campo compatibilidade"],
  },
  {
    topic: "Privacidade",
    q: "Como levar os dados para outro aparelho?",
    a: "Crie uma conta (botão Entrar no topo) e entre com o mesmo e-mail no outro aparelho: orçamentos, histórico e notas aparecem lá. Na página Conta ficam os últimos orçamentos salvos. Para mandar para alguém, use Exportar e baixe o PDF ou o TXT.",
    keywords: [
      "outro aparelho",
      "outro computador",
      "transferir",
      "trocar celular",
      "conta",
      "login",
      "entrar",
      "sincronizar",
    ],
  },
  {
    topic: "Privacidade",
    q: "O que acontece no modo anônimo?",
    a: "Sem conta, o orçamento some ao fechar a aba, em qualquer janela. Com conta, nada se perde: limpar o navegador, usar modo anônimo ou trocar de aparelho não apaga nada; basta entrar de novo.",
    keywords: ["anonimo", "incognito", "perdi", "sumiram", "desapareceu"],
  },
  {
    topic: "Uso e cuidados",
    q: "Como usar o site no celular?",
    a: "As páginas também funcionam no celular. Abra o menu no topo para navegar; as linhas do editor aparecem em cartões com os campos das peças. O PDF é baixado pelo navegador e pode ficar em Downloads ou Arquivos, conforme seu aparelho. Com conta, você vê no celular os mesmos orçamentos do computador.",
    keywords: ["celular", "mobile", "smartphone", "tablet", "menu"],
  },
  {
    topic: "Uso e cuidados",
    q: "Como alternar entre tema claro e escuro?",
    a: "Use o botão de tema no topo do site. A preferência fica salva neste aparelho. Alterar o tema não apaga componentes, histórico, notas ou conversa.",
    keywords: ["tema", "escuro", "claro", "aparencia"],
  },
  {
    topic: "Uso e cuidados",
    q: "O computador não liga: o que conferir?",
    a: "Desligue da tomada antes de conferir conexões. Verifique tomada, chave da fonte e cabos de alimentação seguindo os manuais. Nunca abra a fonte. Se houver cheiro de queimado, faíscas ou dúvida sobre a instalação, pare de usar e procure assistência técnica qualificada. O Atlas não faz diagnóstico remoto.",
    keywords: ["nao liga", "nao da video", "tela preta", "defeito"],
  },
  {
    topic: "Uso e cuidados",
    q: "Como cuidar da temperatura e limpar o computador?",
    a: "Observe os limites e instruções do fabricante; não existe uma temperatura única ideal para todos os modelos. Desligue e desconecte antes de limpar, mantenha ventilação livre e evite líquidos nas peças. Não abra a fonte. Procure assistência se houver superaquecimento persistente.",
    keywords: ["temperatura", "limpeza", "limpar computador", "poeira", "superaquecimento"],
  },
  {
    topic: "Uso e cuidados",
    q: "O Atlas consegue analisar meu PDF ou consultar preços?",
    a: "Não. Atlas usa orientações cadastradas no site e não lê PDFs nem consulta lojas. Ele lê o orçamento que está aberto para responder total, peça mais cara e a verificação básica de compatibilidade. Para revisar a configuração completa, exporte o PDF e anexe-o a uma IA fora do site; confira a resposta nas especificações oficiais antes de comprar.",
    keywords: ["atlas", "chatbot", "bot", "consultar precos", "analisar pdf", "ler pdf"],
  },
  // ---- Biblioteca ampliada (dicas de hardware e do site)
  {
    topic: "Hardware",
    q: "O que é o socket do processador?",
    a: "É o encaixe da placa-mãe onde o processador entra. Processador e placa-mãe precisam usar o mesmo socket: Ryzen 1000 a 5000 usam AM4; Ryzen 7000, 8000 e 9000 usam AM5; Intel Core de 12ª a 14ª geração usam LGA1700; Core Ultra 200 usam LGA1851; 10ª e 11ª geração usam LGA1200.",
    keywords: ["socket", "am4", "am5", "lga1700", "lga1851", "lga1200", "encaixe"],
  },
  {
    topic: "Hardware",
    q: "Processador com F no nome precisa de placa de vídeo?",
    a: "Sim. Modelos Intel terminados em F (ex.: i5-12400F) não têm vídeo integrado: é obrigatório ter placa de vídeo dedicada. Ryzen com G no nome (ex.: 5600G, 8600G) têm vídeo integrado e permitem montar primeiro e comprar a placa de vídeo depois.",
    keywords: ["video integrado", "sem video", "12400f", "apu", "5600g"],
  },
  {
    topic: "Hardware",
    q: "Quanto de memória RAM eu preciso?",
    a: "16 GB atendem bem a jogos e uso geral. 32 GB são indicados para jogos pesados, edição de vídeo e muitos programas abertos. Prefira dois pentes iguais (2x8 GB ou 2x16 GB) e ative o perfil XMP (Intel) ou EXPO (AMD) na BIOS para a memória funcionar na velocidade anunciada.",
    keywords: ["quanto de ram", "16gb", "32gb", "xmp", "expo", "pentes"],
  },
  {
    topic: "Hardware",
    q: "Quanto espaço de armazenamento comprar?",
    a: "1 TB é um bom ponto de partida para jogos atuais. Quem edita vídeo ou tem muitos jogos pode precisar de 2 TB ou mais. Instale o sistema no SSD; um HD pode ficar para arquivos grandes.",
    keywords: ["espaco", "1tb", "2tb", "capacidade", "tb"],
  },
  {
    topic: "Hardware",
    q: "Qual potência de fonte eu preciso?",
    a: "Some o consumo do processador e da placa de vídeo, acrescente cerca de 80 W para o resto do sistema e deixe folga de 30% a 40%. Ficar acima de 80% da capacidade da fonte o tempo todo não é recomendado. A verificação de compatibilidade do site faz essa estimativa quando você informa os modelos e a potência (ex.: 650W). Atenção: a estimativa é aproximada. A tabela de consumo do site tem data de revisão (aparece no aviso de energia) e exige atualização periódica, então confira sempre o consumo oficial (TDP/TBP) e a fonte recomendada no site do fabricante.",
    keywords: ["potencia", "quantos watts", "650w", "750w", "consumo"],
  },
  {
    topic: "Montagem",
    q: "O que é gargalo?",
    a: "Gargalo acontece quando uma peça limita o desempenho da outra, como um processador fraco com uma placa de vídeo muito forte. Equilibre processador e placa de vídeo para o uso (jogos, edição, trabalho) e a resolução do monitor. Peças compatíveis ainda podem ter gargalo: o pedido pronto para IA (no PDF e no Atlas) pede que ela confirme a compatibilidade e avise se o PC vai travar ou ficar lento.",
    keywords: ["gargalo", "bottleneck", "limita", "equilibrio"],
  },
  {
    topic: "Montagem",
    q: "Como funciona a verificação de compatibilidade?",
    a: "O site compara o que você escreveu em Categoria, Modelo e Compatibilidade: socket do processador e da placa-mãe (AM4, AM5, LGA1151, LGA1200, LGA1700, LGA1851), tipo de memória (DDR3, DDR4, DDR5), consumo estimado x potência da fonte, socket citado pelo cooler e M.2. Os avisos aparecem como Atenção, Conferir ou Ok, com um ícone na tabela e um painel em Detalhes. É uma verificação básica e local: confirme sempre no site do fabricante. Se você marcar Compatível? = Sim, isso tem prioridade.",
    keywords: [
      "verificacao",
      "avisos",
      "atencao",
      "conferir",
      "ocultar avisos",
      "esta tudo compativel",
    ],
  },
  {
    topic: "Montagem",
    q: "Cooler e gabinete: o que conferir?",
    a: "O cooler precisa suportar o socket do processador e caber no gabinete (altura em mm). Water cooler precisa de espaço para o radiador (120, 240 ou 360 mm). Confira também o comprimento máximo de placa de vídeo e o formato de placa-mãe aceito pelo gabinete (ATX, micro-ATX, Mini-ITX).",
    keywords: ["altura do cooler", "radiador", "240mm", "360mm", "cabe no gabinete"],
  },
  {
    topic: "Privacidade",
    q: "Como guardar uma cópia do meu orçamento?",
    a: "Na barra Exportar (no Início, em Detalhes, no Histórico ou em Notas), escolha PDF ou TXT e clique em Baixar. O arquivo fica salvo no seu aparelho e pode ser enviado a quem quiser. Os dados do editor continuam apenas neste navegador.",
    keywords: ["copia", "guardar", "salvar arquivo", "exportar dados", "backup"],
  },
  {
    topic: "Privacidade",
    q: "Como apagar todos os meus dados?",
    a: "No Início, use Limpar Tudo para apagar as peças; no Histórico, exclua os orçamentos salvos; em Notas, use Excluir; no Atlas, a lixeira apaga a conversa. Para remover tudo de uma vez, vá em Conta e use Excluir conta: a conta e todos os dados são apagados na hora. Não dá para desfazer: baixe o PDF antes, se quiser guardar.",
    keywords: ["apagar tudo", "apagar dados", "resetar", "zerar", "excluir tudo"],
  },
  {
    topic: "Orçamentos",
    q: "Por que o total está R$ 0,00?",
    a: "O total soma apenas as peças marcadas (valor x quantidade). Sem nenhuma peça marcada, o total é R$ 0,00. Marque a caixinha das peças que entram no orçamento e o valor se atualiza na hora.",
    keywords: ["total zerado", "zero", "0,00", "nao soma", "total errado"],
  },
  {
    topic: "Uso e cuidados",
    q: "O site funciona sem internet?",
    a: "Precisa de internet para abrir o site e para salvar na conta. Se a conexão cair com o site aberto, você continua editando; o que mudou é enviado sozinho quando a internet voltar (o topo mostra Sem conexão enquanto isso). O site não manda notificações nem lembretes; e-mails só para confirmar cadastro e trocar senha.",
    keywords: ["offline", "sem internet", "servidor", "notificacao", "lembrete"],
  },
  // ---- Primeiros passos e uso do site
  {
    topic: "Primeiros passos",
    q: "Como usar o site? (passo a passo)",
    a: "1) No Início, clique em Adicionar Linha e preencha cada peça: categoria, marca, modelo, compatibilidade, loja, valor e quantidade. 2) Informe o Orçamento Máximo para ver quanto sobra ou falta. 3) Marque as peças que entram na conta: o total soma só as marcadas. 4) Confira os ícones de compatibilidade na coluna # (e o painel completo em Detalhes). 5) Clique em Confirmar e enviar para Detalhes para revisar e salvar no Histórico. 6) Na barra Exportar, escolha PDF ou TXT e clique em Visualizar ou Baixar.",
    keywords: [
      "como usar",
      "como uso",
      "usar o site",
      "passo a passo",
      "tutorial",
      "primeiros passos",
      "como funciona o site",
      "comecar a usar",
    ],
  },
  {
    topic: "Primeiros passos",
    q: "Para que serve cada página?",
    a: "Início: editor das peças, orçamento máximo e total. Detalhes: revisão das peças confirmadas, painel de compatibilidade com filtros e exportação. Histórico: orçamentos salvos para comparar, recuperar ou exportar. Notas: bloco de anotações com até 4.000 caracteres. FAQ: esta central de perguntas. Sobre: o que o site faz e os créditos. O Atlas, no canto da tela, responde dúvidas em qualquer página.",
    keywords: ["paginas", "cada pagina", "navegar", "para que serve", "onde fica", "telas"],
  },
  {
    topic: "Exportação",
    q: "Como funciona a barra Exportar?",
    a: "Escolha o formato (PDF ou TXT) no seletor e clique em Visualizar para conferir antes, ou em Baixar para salvar direto. Na página Notas, o ícone de copiar coloca o texto na área de transferência. O formato escolhido fica lembrado neste navegador.",
    keywords: ["barra exportar", "visualizar", "formato", "pdf ou txt", "baixar direto"],
  },
  {
    topic: "Exportação",
    q: "O que vem no PDF?",
    a: "Cabeçalho com data, cartões de resumo (orçamento máximo, total selecionado, diferença e total de itens), avisos de compatibilidade, um cartão por peça com todos os campos e links clicáveis, o total e, no final, o rodapé com os créditos do autor. Todas as páginas trazem numeração Página X de Y.",
    keywords: ["o que vem no pdf", "conteudo do pdf", "creditos", "rodape", "layout do pdf"],
  },
  {
    topic: "Montagem",
    q: "Como filtrar os avisos de compatibilidade?",
    a: "Em Detalhes, o painel de compatibilidade tem filtros por nível (Atenção, Conferir, Ok), por tipo (Socket, Memória, Fonte, Cooler, Armazenamento) e um campo de busca por palavra-chave, como o modelo da peça ou AM5. O site reconhece sockets, chipsets (ex.: B550, B650, Z790), tipos de memória e potência da fonte pelo texto que você escreve.",
    keywords: ["filtrar avisos", "filtro", "palavra chave", "chipset", "b550", "b650", "z790"],
  },
  {
    topic: "Montagem",
    q: "O que eu escrevo para a IA revisar meu PC? (prompt pronto)",
    a: 'Peça ao Atlas: "como peço para a IA?" ou "me dá um prompt". Ele monta um pedido completo já com as suas peças, o total e o orçamento, e mostra o botão Copiar pedido para a IA. Depois é só colar no ChatGPT, Gemini, Copilot, Claude ou outra IA, completar o uso principal do PC (jogos, trabalho, estudo) e, se quiser, anexar o PDF. O pedido solicita a análise de compatibilidade, equilíbrio entre processador e placa de vídeo, peças faltando e onde economizar. Confira a resposta nas especificações oficiais: IA também erra.',
    keywords: [
      "prompt",
      "chatgpt",
      "gemini",
      "copilot",
      "pedir para ia",
      "pedir pra ia",
      "o que escrever",
    ],
  },
  {
    topic: "Montagem",
    q: "A IA avisa se o PC vai travar mesmo com tudo compatível?",
    a: "Sim. O pedido pronto (no final do PDF, no FAQ e no Atlas) pede que a IA teste a compatibilidade e também os gargalos. Se tudo encaixar, ela confirma que é compatível, mas avisa quando uma peça vai limitar as outras ou deixar o PC travando, lento ou com poucos FPS, como processador fraco para a placa de vídeo, pouca memória RAM, HD no lugar de SSD ou fonte no limite, e diz o que trocar. A resposta começa com um veredito: tudo compatível e equilibrado, compatível com gargalo ou incompatível.",
    keywords: [
      "travar",
      "travando",
      "lento",
      "fps",
      "gargalo",
      "ia avisa",
      "compativel mas",
      "desempenho",
      "engasgar",
    ],
  },
];
export function filterHelp(query: string, topic: string) {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return HELP_QUESTIONS.filter(
    (item) =>
      (topic === "Tudo" || item.topic === topic) &&
      words.every((word) => normalize(`${item.q} ${item.a} ${item.topic}`).includes(word)),
  );
}

export function supportSuggestions(topic: string) {
  const preferred =
    topic === "Tudo"
      ? [
          HELP_QUESTIONS[5],
          HELP_QUESTIONS[1],
          HELP_QUESTIONS[9],
          HELP_QUESTIONS[10],
          HELP_QUESTIONS[20],
        ]
      : HELP_QUESTIONS.filter((item) => item.topic === topic).slice(0, 5);
  return preferred.flatMap((item) => (item ? [item.q] : []));
}
