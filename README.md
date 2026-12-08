# CMPR

Custo Médio Por Reunião

https://dotenorio.github.io/cmpr/

## Como funciona

Informe o salário mensal de cada participante (ou a média salarial e o número de pessoas) e quantas horas eles trabalham por mês. O CMPR soma o valor da hora de cada um e mostra, em tempo real, quanto a reunião já custou. A reunião fica salva no navegador: dá para recarregar a página ou fechar e reabrir o app sem perder a contagem. Ao encerrar, aparece um resumo que pode ser copiado.

Funciona offline e pode ser instalado como app (PWA), com tema claro e escuro.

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
