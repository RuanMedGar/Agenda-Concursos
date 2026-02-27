---
description: Chapéu 2: Refatoração (Melhoria Interna)
---

Melhorar a estrutura interna sem alterar o comportamento observável.

1. **Regra de Três:** Refatore na terceira vez que fizer algo semelhante.
2. **Identificação:** Procure por "Maus Cheiros" (código duplicado, métodos longos, classes gigantes).
3. **Ação:**
   - Extrair métodos com nomes que revelem intenção.
   - Mover campos/métodos para classes coesas.
   - Substituir condicionais por Polimorfismo ou Cláusulas de Guarda (`return` antecipado).
4. **Regra do Escoteiro:** Deixe o código mais limpo do que encontrou.
5. **Atenção:** Nunca adicione funcionalidades novas enquanto estiver com o chapéu de refatoração.
