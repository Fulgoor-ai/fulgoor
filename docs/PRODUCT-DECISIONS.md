# Decisões de produto (UI)

Respostas para os fluxos que os layouts deixam em aberto (MIR-57). Cada item segue a
recomendação da issue até o Lucas aprovar ou ajustar. Item ainda sem aprovação explícita
está marcado **(recomendação)**; as issues de tela seguem a recomendação enquanto isso.

Preço, composição do kit, frete e crédito são decisões comerciais da oferta do piloto
(MIR-80) e viram regra única no backend. Aqui fica só o que é de UI.

## Kit de decants

- **Capacidade:** 4 decants, como diz o "Como funciona" ("Recomendamos quatro perfumes").
  O número vem da cotação do backend; 4 é o valor padrão até a MIR-80. **(recomendação)**
- **Kit cheio:** "Adicionar decante" fica desabilitado com o motivo visível ("Seu kit já tem
  4 perfumes"). Cada item do kit tem "Trocar". **(recomendação)**
- **Sem duplicado:** o mesmo perfume não entra duas vezes. O botão vira "No seu kit".
- **"Adicionar outra":** volta para a conversa e envia "Quero mais uma opção para o meu kit".
  **(recomendação)**
- **Preço no card:** "a partir de" com o menor preço entre as apresentações
  (`fromPriceCents`, MIR-61). Cada apresentação mostra o próprio preço.
- **O kit guarda apresentações** (ex.: decant de 5 ml), não perfumes. Preço e disponibilidade
  são buscados de novo ao abrir o kit; nada disso é verdade no aparelho.

## Comparação

- **O que compara:** os perfumes do último carrossel da conversa. Com mais de 3, a pessoa
  escolhe até 3 por chips de filtro. **(recomendação)**
- **Dimensões:** Doçura, Frescor, Intensidade e Fixação, de 0 a 1. Texto legível por faixa:
  até 0,33 "baixa", até 0,66 "média", acima "alta". **(recomendação)**

## Menu

- **Itens:** Nova conversa, Minhas conversas, Meu kit, Como funciona e Ajuda. **(recomendação)**
- **Sem login de cliente** neste projeto. O pedido é acompanhado por link com token (MIR-109).
- **Desktop (1024 px ou mais):** sem menu; o header mostra Como funciona, Minhas conversas e
  o carrinho (ver "Responsivo" na skill `design-system`).

## Persistência no aparelho

- `localStorage` guarda a **seleção do kit** e a **lista de conversas**. **(recomendação)**
- Pedidos, pagamentos e os turnos da conversa (para métricas) ficam no backend.
- Nenhum preço ou disponibilidade guardado no aparelho é tratado como verdade.
- Formato versionado; dado inválido ou de versão antiga é descartado sem quebrar a página.
- Conta e sincronização entre aparelhos ficam para depois.

## Textos

- Remover o chip "Perfumes alemães" (o foco é perfumaria árabe).
- "Why This Is A Match" → **"Por que combina com você"**.
- "MATCH!" → **"Combina com você"**, sem porcentagem, até existir um cálculo real.
  **(recomendação)**
- **Descrição do perfume no detalhe:** texto próprio, escrito no painel `/admin` (campo
  `description` do `Product`, MIR-61). Nunca copiado de site de terceiros.
  **(em aberto: quem escreve os textos do piloto)**
- Nenhum texto em inglês na UI.

## Em aberto

- Quem escreve as descrições dos perfumes do piloto.
- Capacidade final do kit e regra de preço (MIR-80).
