# CMPR

Custo Médio Por Reunião

https://dotenorio.github.io/cmpr/

## Como funciona

Informe o salário mensal de cada participante (ou a média salarial e o número de pessoas) e quantas horas eles trabalham por mês. O CMPR soma o valor da hora de cada um e mostra, em tempo real, quanto a reunião já custou. A reunião fica salva no navegador: dá para recarregar a página ou fechar e reabrir o app sem perder a contagem. Ao encerrar, aparece um resumo que pode ser copiado.

Funciona offline e pode ser instalado como app (PWA), com tema claro e escuro.

## Link para a agenda

Antes de começar, o CMPR mostra a estimativa de custo para a duração prevista. O botão **Copiar link para a agenda** gera um link com os dados da reunião, para colar na descrição do evento (Google Calendar, Outlook etc.). Quem abre o link vê o formulário preenchido e a estimativa, e só precisa clicar em **Iniciar reunião**. Durante a reunião, o CMPR avisa quando ela passa do tempo previsto.

O link leva só a média salarial e o número de pessoas, nunca o salário de cada um, e dá exatamente o mesmo custo. Também dá para montar o link à mão:

| Parâmetro | Significado | Exemplo |
| --- | --- | --- |
| `media` | Média salarial mensal | `media=4000` |
| `pessoas` | Número de participantes (2 ou mais) | `pessoas=5` |
| `salarios` | Salários separados por vírgula, no lugar de `media` e `pessoas` | `salarios=5000,3000` |
| `horas` | Horas trabalhadas por mês | `horas=200` |
| `duracao` | Duração prevista, em minutos | `duracao=60` |

Exemplo: https://dotenorio.github.io/cmpr/?media=4000&pessoas=5&horas=200&duracao=60

## Capturas de tela

| Nova reunião | Em reunião | Resumo |
| --- | --- | --- |
| ![Nova reunião](./screenshots/setup.png) | ![Em reunião](./screenshots/meeting.png) | ![Resumo da última reunião](./screenshots/report.png) |

Tema escuro:

![Em reunião, tema escuro](./screenshots/meeting-dark.png)

## Desenvolvimento

Requer Node.js 22 ou mais novo.

```bash
npm install
npm run dev    # abre em http://localhost:8000
npm run lint
npm test
```

O site é estático: tudo fica em `src/` e não há etapa de build.

## TODO

- Veja a [issues](https://github.com/dotenorio/cmpr/issues) do projeto

## Deixe sua estrela

:star: :star: :star:
