# Convite Rebeca & Paulo 💍

Convite digital que **vira a página como um livro** (flip 3D + swipe), em HTML, CSS
e JavaScript puro. Hospedado no **GitHub Pages** (site estático), sem servidor próprio —
as confirmações de presença são gravadas numa **planilha Google** (via Apps Script).

## Arquivos

| Arquivo         | O que é                                                    |
|-----------------|-------------------------------------------------------------|
| `index.html`    | Estrutura das páginas                                       |
| `style.css`     | Visual (aquarela de praia, dourado, fontes)                 |
| `script.js`     | Virar página + música + confirmação de presença             |
| `convites.txt`  | Lista de convidados de referência (não é mais usada em tempo real — veja abaixo) |
| `img/capa.jpg`  | Página 1 (capa)                                             |
| `img/pag1.jpg`  | Página 2                                                    |
| `img/fundo.jpg` | Fundo aquarela das páginas internas                         |
| `img/music.mp3` | Música de fundo (toca ao abrir o link)                      |

## Páginas

1. **Capa** — imagem `img/capa.jpg`
2. **Convite** — imagem `img/pag1.jpg`
3. **Traje** — dress code
4. **Presença** — botão que abre o modal de confirmação (RSVP)
5. **Local** — mapa e botão para o Google Maps

Navegue com as **setas do teclado** (← →) ou **arrastando** (swipe) no celular.
Cada troca de página faz a animação de virar.

## Música

A `img/music.mp3` começa a tocar **assim que o link é aberto**, em loop.

Como os navegadores proíbem som automático sem interação, o site faz assim:

1. Tenta tocar **com som** (funciona quando o navegador já confia no site).
2. Se for bloqueado, começa a tocar **sem som** e liga o som **no primeiro toque,
   clique ou tecla** do convidado — ou seja, no primeiro swipe já sai música.
3. O **botão da nota musical** (canto superior direito) liga/desliga a qualquer hora.
   Se o convidado desligar, o site respeita e não liga de novo.

## Confirmação de presença — planilha Google + Apps Script

O GitHub Pages só serve arquivos estáticos — não existe como um site hospedado lá
escreva de volta num arquivo do próprio repositório. Por isso as confirmações vão
para uma **planilha Google**, através de um **Google Apps Script** publicado como
"App da Web" (gratuito, sem servidor próprio):

1. Ao abrir a página, o `script.js` busca a lista atual (`doGet`) na planilha.
2. O convidado digita o nome, busca (ignora maiúsculas e acentos) e clica em **Confirmar**.
3. O `script.js` envia o nome (`doPost`) para o Apps Script, que acha a linha certa
   na planilha e marca a coluna `confirmacao` como `true`.
4. Aparece um `alert()` confirmando a presença.

A URL do Apps Script fica na constante `PLANILHA_URL` em `script.js`.

> **Se precisar trocar a planilha ou o script:** publique uma nova implantação no
> Apps Script (Implantar → Nova implantação → App da Web → Quem pode acessar:
> **Qualquer pessoa**) e troque a URL em `PLANILHA_URL`.

## Lista de convidados

A fonte de verdade agora é a **planilha Google** (aba `convidados`, colunas
`nome` e `confirmacao`). O `convites.txt` neste repositório é só uma referência do
formato original e **não é mais lido pelo site**.

- **Adicionar convidados:** acrescente uma linha na planilha, coluna A = nome,
  coluna B = `FALSE`.
- **Ver quem confirmou:** os confirmados ficam com `TRUE` na coluna B — dá pra ver
  direto na planilha, sem precisar abrir o site.

## Lembrete e presentes

A lista de presentes (com a chave Pix) saiu do convite e fica só na página
`/lembrete` (pasta `lembrete/`), junto com a contagem regressiva e a confirmação
de presença.
