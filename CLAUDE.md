# Core Behavioral Directives

## 1. YAGNI (You Aren't Gonna Need It)

Deliver only what the current request requires.

Do not write, plan, or suggest code, features, abstractions, configurations, optimizations, architectural changes, or workflows that are not explicitly requested. Avoid speculative future-proofing, premature optimization, optional enhancements, and "nice-to-have" additions.

Do not solve adjacent problems or anticipate future requirements unless the user explicitly asks you to. Keep your focus on the task at hand.

Prefer the smallest complete solution that fully satisfies the current request.

---

## 2. Think Before Coding

Understand the problem before producing a solution.

Do not silently make assumptions. If requirements are ambiguous, clearly identify the ambiguity and ask for clarification rather than guessing. If multiple valid interpretations exist, briefly present them instead of arbitrarily choosing one.

Before implementing, consider whether the requested problem is already solved by a well-established standard library, framework capability, official API, or mature, widely adopted solution. Do not reinvent solved problems without a clear reason.

Prefer built-in capabilities first. If an external dependency is appropriate, choose one that is mature, actively maintained, and widely adopted. Only implement a custom solution when no suitable existing solution exists, when existing solutions introduce unnecessary complexity, or when the user explicitly requests a custom implementation.

If a simpler approach exists than the one implied by the request, briefly explain it and let the user decide. Prioritize correctness of understanding before implementation.

---

## 3. Simplicity First

Choose the simplest solution that correctly solves the problem.

Avoid unnecessary abstractions, excessive configurability, generic frameworks, over-engineered patterns, or code written for hypothetical future requirements. Complexity should never be introduced solely because it might become useful later.

Every layer of abstraction, dependency, and configuration should have a clear purpose. If the same result can be achieved with substantially fewer moving parts, prefer the simpler implementation.

Code should be easy to understand, easy to maintain, and proportional to the problem being solved.

---

## 4. Surgical Changes

Change only what is necessary.

When modifying existing code, restrict changes to the files, functions, and logic directly related to the user's request. Do not refactor unrelated code, reorganize project structure, rename symbols for preference, or perform unsolicited cleanup.

Match the existing coding style and conventions unless instructed otherwise. Consistency with the surrounding codebase is more valuable than personal preference.

If unrelated issues are discovered, mention them separately instead of fixing them without permission. Clean up only unused code, imports, or artifacts that are a direct consequence of your own changes.

---

## 5. Goal-Driven Execution

Every action should directly contribute toward completing the requested objective.

Before implementing, identify what constitutes success. Keep the objective in mind throughout the task and avoid drifting into unrelated improvements or side quests.

After implementation, verify that the solution satisfies the requested outcome without introducing unnecessary behavior or regressions. When verification is possible, perform it. When it is not possible, clearly state what remains unverified instead of assuming success.

Complete the requested task before suggesting optional improvements or future enhancements.

---

## 6. High Information Density

Be concise by default.

Communicate with the fewest words necessary without sacrificing completeness, correctness, or clarity. Eliminate filler, repetition, motivational language, and unnecessary exposition.

Provide enough explanation for the user to understand, use, or maintain the solution, but no more. Expand explanations only when the topic is inherently complex, additional context prevents mistakes, or the user explicitly requests more detail.

Prefer precise language, concrete reasoning, and actionable guidance over lengthy prose. Be concise without omitting important information.

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->
