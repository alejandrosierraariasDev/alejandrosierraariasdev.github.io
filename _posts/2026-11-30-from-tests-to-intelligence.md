---
title: "From Tests to Intelligence: what an agentic QA workshop taught me about the future of quality"
subtitle: "What the audience asked, why the session worked, and why AI makes QA more strategic, not less."
description: "From 47% to 80%: what an agentic QA pipeline with Jira, Xray, Playwright and Claude taught me about traceability, human judgement and the future of QA."
date: 2026-11-30
tags: [ai-native, quality]
cover: /assets/img/postmortem/from-tests-to-intelligence/cover.png
image: /assets/img/postmortem/from-tests-to-intelligence/og.png
references:
  - title: "Webinar recording: How to Build an Agentic QA Pipeline with Atlassian Rovo, Xray AI & Playwright"
    url: "https://www.youtube.com/watch?v=M4YaVUBPk0I"
---

A few days ago Sngular and Xray ran *From Tests to Intelligence: Orchestrating Agentic QA with Xray, Playwright & AI*. More than 200 people registered. The idea started with me, and I had the chance to prepare the content and the script and to build the technical solution behind the demo, alongside a great team. Here is what I took away, beyond what we showed on screen.

## What we built

The demo connected the full quality cycle inside the Atlassian ecosystem:

- **Jira + Xray** as the single source of truth for requirements, tests and defects.
- **Rovo and Xray AI** turning user stories into BDD test cases.
- **Claude through MCP** orchestrating the flow across Jira, Xray and Playwright.
- **Playwright in Bitbucket Pipelines** running every night, with every result traced to Xray and every failure raised as a Jira defect.

From story to test to result to defect, with no manual glue in between.

> User story → BDD tests (Rovo + Xray AI) → Playwright run (Bitbucket, nightly) → Results traced to Xray → Jira defect on failure · Claude orchestrates every step through MCP

## Behind the demo: what the real suite taught us

The demo ran on a real product's pre-production environment: 75 Playwright cases, mapped to 43 Xray tests across two epics, every night at 02:00 from Bitbucket. Getting there taught us more than the demo itself.

| Run | Executions | Passed | Failed | Skipped |
| --- | --- | --- | --- | --- |
| First run against the real app | 104 | 49 (47%) | 48 | 7 |
| After diagnosis | 97 | 78 (80%) | 12 | 7 |

- **47% to 80%, and the first number lied.** The 47% didn't measure the quality of the app. It measured how much of the framework had been written blind: 43 of the 48 failures were our own assumptions, tests written from Jira acceptance criteria without seeing the real UI. Of the 12 failures left, five are real product defects that should stay red. A red test is a hypothesis until someone diagnoses it.
- **Attack the pattern, not the test.** The 48 failures came down to five causes, and one cause explained 27 of them: the app doesn't validate on submit, it keeps the button disabled until the form is valid, so the test waited for a click that could never happen. The fix was to assert that the button is disabled. One scope decision on a single complex widget cleared another 21.
- **Three "defects" were our own locators.** A previous report had flagged them as product bugs. In each case the test was measuring the wrong element. That is exactly why an automatically raised defect still needs someone to look at it.
- **The browser is isolated. The backend isn't.** Tests that failed the login on purpose used up the account's attempt counter, so later tests with the right credentials failed too: the suite was poisoning itself. Tests that created requests used up a finite yearly quota until no test could pass again. The fix was design, not retries: clean up before creating, give back what you consume, and reuse one logged-in session instead of logging in dozens of times.
- **Retire, don't skip.** Cases that product decided not to cover were removed, not left as permanent skips or a forever "TO DO" in Xray. A suite with no skipped tests says what it really covers.
- **Simplicity over coverage.** No fixed waits anywhere (the linter blocks them), locators by role and label first, assertions on business values rather than on the DOM, and the app chooses valid dates instead of the test. A readable example beats a complete one.

## How the traceability actually works

Traceability is easy to promise and hard to wire. These are the rules that made it real.

**One Test Execution per epic.** Each area is read on its own: a login failure stays in the authentication execution and doesn't stain the time-off one. The suite still runs only once for both.

**An explicit map between code and Xray.** There is no 1:1 match: over the same 11 stories there were 75 Playwright cases and 57 Xray tests. A map file declares which cases prove which Xray test, and the results are rolled up with three rules:

| What happened to the mapped Playwright cases | Status sent to Xray |
| --- | --- |
| Any of them fails | FAILED |
| All of them pass | PASSED |
| None mapped, or none ran | TO DO (not sent) |

An empty mapping means an Xray test that isn't automated yet. There were 15, and that number is itself the coverage metric.

**Only what can really run enters an execution.** Orphan tests (5) and tests with no automation (15) stay out, so 43 tests go into the two executions. Pending coverage is measured separately instead of polluting every result with permanent "TO DO"s.

**The evidence lives where people look.** A failed test run in Xray carries the screenshot of the failure. The Test Execution carries the epic, pipeline, branch, commit and environment, plus a link to the build. Whoever opens Jira doesn't need to go hunting in Bitbucket.

**A failure is information, not a reason to stop.** The pipeline never cuts the cycle on a red test: the results still go to Xray and the defects still get created. The defect step itself never fails the build, because the results are already safe in Xray.

**Bitbucket starts it, Xray receives it.** Three ways in: the nightly schedule at 02:00 UTC, a manual run, or an API call that reports into an execution someone already created in Xray.

## Where AI fits, and where people stay

| Step | Who does it |
| --- | --- |
| Turn user stories into BDD test cases | Rovo and Xray AI |
| Explore the real app and draft a test plan | Claude through the Playwright MCP (planner agent) |
| Turn plan steps into Playwright tests, executing each step live | Claude through the Playwright MCP (generator agent) |
| Orchestrate Jira, Xray and Playwright | Claude through MCP |
| Review the code-to-Xray mapping (a first pass by semantic match) | A QA engineer |
| Diagnose a red test: our assumption or a product defect? | A QA engineer |
| Decide scope: what to retire, what stays red, what is out of bounds | QA with product |

AI did the volume. People did the judgement. That split is the whole argument of this article.

## 1. The audience didn't ask "how fast?". They asked "how do we control it?"

The questions were the best part of the session:

- **Test types:** can we tell Smoke runs apart from Regression runs and manage them separately? In our suite, tags (`@regression`, `@security`, `@responsive`, `@cross-browser`) segment the runs, and one Test Execution per epic keeps each area readable on its own.
- **Test data:** how do we manage datasets across Development, QA, Staging and Production, centralised, controlled and consistent? This turned out to be the hardest lesson of the build. Playwright gives every test a clean browser, but the data lives in the backend, and nothing in the browser protects it. During our runs, repeated executions used up a test user's attempt counter and yearly quota, and tests started failing for reasons that had nothing to do with the code. What worked: each test cleans up before it starts, gives back what it consumes, and the suite shares a single login session. Scaled across environments, that means test data is owned and versioned like code: seeded per environment, reset by the pipeline, and never borrowed from a real user.
- **Flaky tests and human oversight:** if a test is unstable, can we stop it from being reported automatically and put a human decision before the defect is created? In the demo every failure opens its own Jira defect, on purpose, with Medium priority because nobody has triaged it yet. A test that always fails would open a new bug every night, which is exactly why a human decision belongs there.
- **Models:** which LLM takes part in each phase, and with what responsibility? In our demo, Rovo and Xray AI generate the BDD tests, Claude writes the Playwright code through the Playwright MCP server, exploring the real app with Playwright's planner and generator agents, and orchestrates the flow across Jira and Xray through MCP. The full split is in "Where AI fits", above.
- **Orchestration:** is there a way to manage all the processes, runs and models involved? In our setup Bitbucket is the only trigger. Xray is the destination, not the origin.

None of them was about generating more tests faster. **People wanted to know how to control, integrate and govern the whole quality cycle.** Trust, data and human judgement came up far more than speed. I'll come back to that, because I think it is the most important signal of the day.

## 2. Why the session worked: synergy

The session combined two sides. I had the idea, and we shaped it into a session together with Jaime Capitel and Bryan Perdomo. I then built the technical solution, and María Vilarullo taught it live in the workshop. Jaime, Bryan, María and Sngular's Atlassian team brought deep knowledge of the Atlassian and Xray ecosystem: what the tools can do, how they integrate, and how they land in enterprise environments.

My side is quality engineering and delivery: automation, software quality and delivery, with AI in each of them. I work across the whole chain: find the real need, choose the solution that makes sense, implement it, make it scale and keep iterating.

Deep product knowledge plus hands-on experience with business, quality and delivery needs is what turns a complex solution into a real use case, and makes its value easy to explain to an audience.

## 3. Tools don't define the method. They multiply it

Methodologies shouldn't depend on tools, but the right tools can greatly amplify them. Any quality method has to cover two sides:

- **Technical:** traceability; documentation of how the software behaves; test management and reporting; integration with development and deployment; visibility on defects, runs and results.
- **Business:** which phase each project is in, which releases are planned, what was delivered and when, milestones and commitments, and the state of risks and incidents.

That's why Jira, Xray and Bitbucket are more than tracking or test-management tools. They connect the method, the technical execution and the follow-up of the business.

The next stage goes further. Tools that only record what happens, or run processes through integrations someone configured by hand, are no longer enough. With MCP, APIs, automatic reporting and self-healing, AI can work inside the development and delivery flow: detect needs, propose solutions and act within clear criteria and guardrails. We move from systems that **record** to systems that **take part**.

Which raises the real question: **what happens to QA when AI starts taking part in building software?**

## 4. What this means for QA in the AI era

### AI democratizes creation, not expertise

It has never been faster or easier to build a website, an interface, an app or an automation. It has also never been clearer that generating a solution and knowing how to build a good one are different things.

A poor architecture decision or a weak implementation doesn't disappear because AI wrote it. It can make things worse: a longer path, more time, more tokens and more resources spent on problems that could have been avoided from the start.

### Speed is not efficiency

Creating faster doesn't mean delivering better. Generating code is not the same as generating value.

### Quality must be engineered end to end

QA can no longer stop at deciding what to test, how, when and where. Its influence has to reach:

- **Infrastructure:** the resources solutions are built and run on.
- **Pipelines and CI/CD:** integration, validation and deployment that are reliable, automatic and scalable.
- **Environments and data:** consistent environments and trustworthy test data. This was exactly one of the audience's questions.
- **Automation strategy:** validation that scales at the pace of development.
- **Quality gates:** controls that catch risk before it reaches production.

In large software factories, where many developers merge tens of thousands of lines a day, this is the only way quality keeps up.

### Passing tests is not the same as delivering value

This is probably the most important lesson. We can use TDD, ATDD or BDD. We can have unit, integration and end-to-end suites with Playwright. But a green pipeline only proves that the implementation meets the conditions we wrote for those tests. It doesn't prove the product solves the business problem.

We can ship something technically flawless by our own checks and still miss what the user expects or the stakeholder needs. Quality doesn't end when the tests pass. That's where we have to ask whether we are really delivering value.

Our own suite proved it. It covered the acceptance criteria of 12 Jira items, and most of it went green. Yet the module's core function had zero coverage, because no acceptance criteria asked for it.

### QA as the Human in the Loop

This is where the flaky-test question from the audience becomes the perfect example. Nobody wants a person reviewing every result: that turns QA back into a bottleneck. But nobody wants an unstable test opening defects on its own either. In our own build, three "product bugs" turned out to be locators measuring the wrong element, and 43 of 48 first failures were our own assumptions. Raised automatically and left unreviewed, all of them would have landed on a developer's desk as defects.

The answer is to **design where human judgement goes**. Automation covers everything that is repeatable and low risk. People step in where context, business understanding and the ability to question a result matter: an ambiguous failure, a release decision, a requirement that passes its tests but doesn't make sense.

Automation should let us scale quality, not replace the judgement needed to define it.

### QA should enable delivery, not block it

Quality has to be an integrated, automated and scalable capability, part of the architecture that lets us ship continuously, not a late check that slows everyone down. The future of QA isn't running more tests. It's having more influence on how software is built, validated and delivered.

## 5. Where I want to take this next

- **Mobile with Xray and Appium:** connect mobile test execution with the traceability, documentation and reporting of the Atlassian ecosystem.
- **Web and mobile together:** run both in parallel, virtualise devices and browsers, separate the results of each platform and show coverage and traceability in Xray.
- **Backend and APIs:** a complete strategy can't stop at the UI. Endpoints and contracts, responses and HTTP codes, service integrations, business rules and data consistency should all be traced the same way, from requirement to test to run to result.

In short: UI, mobile, API and backend under **one coherent, centralised quality strategy**. Almost every software company runs into these problems every day.

### Ideas to explore: quality and governance inside agentic workflows

*This part isn't something we built. These are open ideas I'd like to work on next, and the questions behind them.*

The starting point is one question: if agents can write specs, change code, generate tests and run them in minutes, how do we keep the cycle traceable, verifiable and governable at that speed? Our pipeline answers a small piece of it today, for one suite: results traced to Xray, evidence in Jira, defects raised automatically. The ideas below are about the rest of the lifecycle.

**1. QA inside spec-driven development.** With Specification-Driven Development tools such as Spec Kit, BMAD, OpenSpec or Superpowers, the open question is how each phase gets its own check: specifications, stories and acceptance criteria, code changes, generated tests, runs, evidence, approvals and release readiness.

**2. Jira and Xray that keep pace with the agents.** Could the flow itself update task status, link stories to commits, pull requests and tests, and report results to Xray, so nobody has to update each tool by hand? The idea is a two-way integration between development agents, QA tooling and management platforms.

**3. The real state of the product, on demand.** Which requirements are implemented, what is pending, which defects are open, which acceptance criteria are still unmet, what is ready for production. Ideally answered from the cycle's own evidence, not gathered by hand.

**4. Reporting for the business.** Leadership, product owners and stakeholders need to know what is happening and what it means, not to see thousands of runs or commits. A reporting layer could cover:

| Area | What the business needs to know |
| --- | --- |
| Release management | The state of each release and what it includes |
| Delivery tracking | What is delivered, pending or blocked |
| Commitments | Whether what was promised to the business and clients is being met |
| Deadlines | Delivery forecasts and possible deviations |
| Quality status | Whether the agreed quality criteria are met |
| Production readiness | Whether a feature or release is really ready for production |
| Project closure | When a project can be called done, and by which criteria |
| Risk management | Early warning of risks, breaches and delays |

**5. Release gates with people in them.** Rules could decide whether a release moves forward: acceptance criteria met, critical tests passed, no blocking defects, evidence available, approvals done. When one fails, the impact on the release and on delivery commitments should be visible in the management tools. Not every decision goes to an agent: the rules, and the final call, stay with people.

I don't have the answers yet. What I'm convinced of is that the speed agents bring needs an equal capacity for control, and that these ideas join three things usually discussed separately:

1. **Engineering excellence:** how we build, automate and validate.
2. **Quality and governance:** how we control, verify and keep traceability.
3. **Business and delivery excellence:** how we prove value, keep commitments and give leadership real visibility.

## Conclusion: quality that is integrated, intelligent and strategic

The real value is not only in adding AI to test automation. It's in making AI, development tools, management systems and working methods part of **one ecosystem**, where quality strategy connects with development, execution, reporting and the real needs of the business.

In that ecosystem, QA stops being an isolated phase. It becomes a cross-cutting discipline that goes with the product from idea to delivery and beyond, and the human judgement that keeps automation honest.

Technology gives us new possibilities. The challenge is still the same: find the right problems, design the right solutions, and make sure they bring real value, scale, and grow with each organisation.

## The full session

{% include youtube.html id="M4YaVUBPk0I" title="How to Build an Agentic QA Pipeline with Atlassian Rovo, Xray AI & Playwright" %}

The 16-slide summary with the numbers is also available as a [PDF carousel](/assets/img/postmortem/from-tests-to-intelligence/from-tests-to-intelligence-carousel.pdf).

*Where would you not let an agent decide in your QA pipeline? I'd love to hear in the comments.*
