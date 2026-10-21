#!/usr/bin/env bash
# Cadastra cursos de exemplo no back-end (POST /cursos) para o catálogo
# ter o que mostrar quando USE_MOCK_API = false.
# Uso (com o back rodando):  bash scripts/seed-cursos.sh
API="${1:-http://localhost:8080}"
post() { curl -s -o /dev/null -w "%{http_code}  $1\n" -X POST "$API/cursos" -H "Content-Type: application/json" -d "$2"; }

post "Python para Automação"      '{"titulo":"Python para Automação","descricao":"Scripts, APIs e automações do dia a dia.","autorId":"a1","aulas":["Boas-vindas","Primeiro script","Projeto final"],"categoria":"Tecnologia","avaliacaoMedia":4.5}'
post "LGPD no Atendimento"        '{"titulo":"LGPD no Atendimento","descricao":"Proteção de dados no contato com clientes.","autorId":"a2","aulas":["O que é a LGPD","Direitos do titular"],"categoria":"Compliance","avaliacaoMedia":4.7}'
post "Gestão Ágil de Projetos"    '{"titulo":"Gestão Ágil de Projetos","descricao":"Scrum, Kanban e rituais ágeis.","autorId":"a3","aulas":["Fundamentos","Scrum","Kanban"],"categoria":"Gestão","avaliacaoMedia":4.5}'
post "Análise de Dados com Power BI" '{"titulo":"Análise de Dados com Power BI","descricao":"Do dado bruto ao painel executivo.","autorId":"a1","aulas":["Fontes","Modelagem","Dashboards"],"categoria":"Dados","avaliacaoMedia":4.8}'
post "Curso novo (sem nota)"      '{"titulo":"Introdução ao Novo Sistema de Crédito","descricao":"Visão geral do fluxo de concessão.","autorId":"a2","aulas":["Visão geral"],"categoria":"Negócios"}'
