import { TraceData } from "./types";

export interface Template {
  id: string;
  name: string;
  description: string;
  data: TraceData;
}

const weatherLookup: TraceData = {
  title: "Weather Lookup Agent",
  participants: [
    { id: "user", label: "User", type: "actor", role: "user" },
    { id: "agent", label: "Agent", type: "participant", role: "llm" },
    { id: "weather_api", label: "Weather API", type: "participant", role: "tool" },
  ],
  steps: [
    {
      from: "user",
      to: "agent",
      label: "What's the weather in SF and NYC?",
      arrow: "sync",
      detail: {
        input: "What's the weather in SF and NYC?",
      },
    },
    {
      type: "note",
      over: ["agent"],
      text: "Need to check weather for both cities",
    },
    {
      type: "par",
      label: "Parallel tool calls",
      branches: [
        {
          label: "SF lookup",
          steps: [
            {
              from: "agent",
              to: "weather_api",
              label: 'get_weather("San Francisco")',
              arrow: "sync",
              activate: true,
              detail: {
                input: { city: "San Francisco", units: "fahrenheit" },
                output: { temp: 62, condition: "foggy" },
                latency_ms: 230,
              },
            },
            {
              from: "weather_api",
              to: "agent",
              label: "62°F, foggy",
              arrow: "response",
              deactivate: true,
            },
          ],
        },
        {
          label: "NYC lookup",
          steps: [
            {
              from: "agent",
              to: "weather_api",
              label: 'get_weather("New York")',
              arrow: "sync",
              activate: true,
              detail: {
                input: { city: "New York", units: "fahrenheit" },
                output: { temp: 45, condition: "cloudy" },
                latency_ms: 310,
              },
            },
            {
              from: "weather_api",
              to: "agent",
              label: "45°F, cloudy",
              arrow: "response",
              deactivate: true,
            },
          ],
        },
      ],
    },
    {
      from: "agent",
      to: "user",
      label: "SF: 62°F foggy, NYC: 45°F cloudy",
      arrow: "response",
      detail: {
        output:
          "San Francisco is 62°F and foggy. New York is 45°F and cloudy.",
        latency_ms: 1450,
        metadata: { model: "claude-sonnet-4-5-20250514", tokens: 84 },
      },
    },
  ],
};

const customerSupportRouter: TraceData = {
  title: "Customer Support Router",
  participants: [
    { id: "user", label: "User", type: "actor", role: "user" },
    { id: "coordinator", label: "Coordinator", type: "participant", role: "llm" },
    { id: "returns_agent", label: "Returns Agent", type: "participant", role: "sub-agent" },
    { id: "billing_agent", label: "Billing Agent", type: "participant", role: "sub-agent" },
    { id: "orders_db", label: "Orders DB", type: "database" },
    { id: "billing_db", label: "Billing DB", type: "database" },
  ],
  steps: [
    {
      from: "user",
      to: "coordinator",
      label: "Return order #4521 and check my subscription",
      arrow: "sync",
      detail: {
        input: "I want to return order #4521 and also check if my subscription renewed",
      },
    },
    {
      type: "note",
      over: ["coordinator"],
      text: "Identified 2 intents: return + subscription check",
    },
    {
      type: "par",
      label: "Concurrent sub-agent delegation",
      branches: [
        {
          label: "Returns handling",
          steps: [
            {
              from: "coordinator",
              to: "returns_agent",
              label: "Handle return for order #4521",
              arrow: "sync",
              activate: true,
              detail: {
                input: { intent: "return", order_id: 4521 },
              },
            },
            {
              from: "returns_agent",
              to: "orders_db",
              label: "lookup_order(4521)",
              arrow: "sync",
              activate: true,
              detail: {
                input: { order_id: 4521 },
                output: { status: "delivered", eligible_for_return: true },
                latency_ms: 45,
              },
            },
            {
              from: "orders_db",
              to: "returns_agent",
              label: "Found, eligible for return",
              arrow: "response",
              deactivate: true,
            },
            {
              from: "returns_agent",
              to: "orders_db",
              label: "initiate_return(4521)",
              arrow: "sync",
              activate: true,
              detail: {
                input: { order_id: 4521 },
                output: { return_label: "RL-98765", status: "initiated" },
                latency_ms: 120,
              },
            },
            {
              from: "orders_db",
              to: "returns_agent",
              label: "Return label generated",
              arrow: "response",
              deactivate: true,
            },
            {
              from: "returns_agent",
              to: "coordinator",
              label: "Return initiated, label sent to email",
              arrow: "response",
              deactivate: true,
            },
          ],
        },
        {
          label: "Billing check",
          steps: [
            {
              from: "coordinator",
              to: "billing_agent",
              label: "Check subscription status",
              arrow: "sync",
              activate: true,
              detail: {
                input: { intent: "subscription_check", user_id: "current" },
              },
            },
            {
              from: "billing_agent",
              to: "billing_db",
              label: "check_subscription(user_id)",
              arrow: "sync",
              activate: true,
              detail: {
                input: { user_id: "current" },
                output: { renewed: "2026-03-01", next_billing: "2026-04-01" },
                latency_ms: 38,
              },
            },
            {
              from: "billing_db",
              to: "billing_agent",
              label: "Renewed March 1, next billing April 1",
              arrow: "response",
              deactivate: true,
            },
            {
              from: "billing_agent",
              to: "coordinator",
              label: "Subscription renewed March 1",
              arrow: "response",
              deactivate: true,
            },
          ],
        },
      ],
    },
    {
      type: "note",
      over: ["coordinator"],
      text: "Synthesizing both sub-agent responses",
    },
    {
      from: "coordinator",
      to: "user",
      label: "Return initiated + subscription renewed March 1",
      arrow: "response",
      detail: {
        output:
          "Your return for order #4521 has been initiated — a return label has been sent to your email. Your subscription renewed on March 1, with the next billing date on April 1.",
        latency_ms: 3200,
      },
    },
  ],
};

const researchAgent: TraceData = {
  title: "Deep Research Agent",
  participants: [
    { id: "user", label: "User", type: "actor", role: "user" },
    { id: "orchestrator", label: "Orchestrator", type: "participant", role: "llm" },
    { id: "web_agent", label: "Web Research", type: "participant", role: "sub-agent" },
    { id: "data_agent", label: "Data Analysis", type: "participant", role: "sub-agent" },
    { id: "search", label: "Search API", type: "participant", role: "tool" },
    { id: "scraper", label: "Scraper", type: "participant", role: "tool" },
    { id: "db", label: "Analytics DB", type: "database" },
  ],
  steps: [
    {
      from: "user",
      to: "orchestrator",
      label: "What's driving the decline in ACME Corp's margins?",
      arrow: "sync",
      detail: {
        input: "What's driving the decline in ACME Corp's margins this quarter?",
      },
    },
    {
      type: "note",
      over: ["orchestrator"],
      text: "Decomposing into web research + internal data analysis",
    },
    {
      type: "par",
      label: "Parallel sub-agent research",
      branches: [
        {
          label: "External research",
          steps: [
            {
              from: "orchestrator",
              to: "web_agent",
              label: "Find public info on ACME margin decline",
              arrow: "sync",
              activate: true,
              detail: {
                input: { task: "research ACME Corp margin decline", sources: "public" },
              },
            },
            {
              type: "par",
              label: "Parallel web lookups",
              branches: [
                {
                  label: "News search",
                  steps: [
                    {
                      from: "web_agent",
                      to: "search",
                      label: 'search("ACME Corp margins Q1 2026")',
                      arrow: "sync",
                      activate: true,
                      detail: {
                        input: { query: "ACME Corp margins Q1 2026", type: "news" },
                        output: { results: 12 },
                        latency_ms: 340,
                      },
                    },
                    {
                      from: "search",
                      to: "web_agent",
                      label: "12 results",
                      arrow: "response",
                      deactivate: true,
                    },
                  ],
                },
                {
                  label: "SEC filing scrape",
                  steps: [
                    {
                      from: "web_agent",
                      to: "scraper",
                      label: "scrape_sec_filing(ACME, 10-Q)",
                      arrow: "sync",
                      activate: true,
                      detail: {
                        input: { company: "ACME Corp", filing: "10-Q" },
                        output: { pages: 48, extracted_tables: 6 },
                        latency_ms: 1800,
                      },
                    },
                    {
                      from: "scraper",
                      to: "web_agent",
                      label: "Filing extracted (48 pages, 6 tables)",
                      arrow: "response",
                      deactivate: true,
                    },
                  ],
                },
              ],
            },
            {
              type: "note",
              over: ["web_agent"],
              text: "Synthesizing news + filing data",
            },
            {
              from: "web_agent",
              to: "orchestrator",
              label: "Supply chain costs up 18%, new tariffs cited",
              arrow: "response",
              deactivate: true,
              detail: {
                output: {
                  finding: "Supply chain costs increased 18% YoY",
                  sources: ["SEC 10-Q", "Reuters", "WSJ"],
                  confidence: 0.92,
                },
              },
            },
          ],
        },
        {
          label: "Internal data analysis",
          steps: [
            {
              from: "orchestrator",
              to: "data_agent",
              label: "Analyze ACME margin data from internal DB",
              arrow: "sync",
              activate: true,
              detail: {
                input: { task: "margin analysis", company: "ACME", period: "Q1 2026" },
              },
            },
            {
              from: "data_agent",
              to: "db",
              label: "query_margins(ACME, Q1_2026)",
              arrow: "sync",
              activate: true,
              detail: {
                input: "SELECT * FROM margins WHERE company='ACME' AND period='Q1_2026'",
                output: { rows: 156 },
                latency_ms: 89,
              },
            },
            {
              from: "db",
              to: "data_agent",
              label: "156 rows returned",
              arrow: "response",
              deactivate: true,
            },
            {
              from: "data_agent",
              to: "db",
              label: "query_cost_breakdown(ACME, Q1_2026)",
              arrow: "sync",
              activate: true,
              detail: {
                input: "SELECT category, amount FROM costs WHERE company='ACME' AND period='Q1_2026'",
                output: { rows: 23, top_category: "logistics" },
                latency_ms: 67,
              },
            },
            {
              from: "db",
              to: "data_agent",
              label: "23 cost categories, logistics #1",
              arrow: "response",
              deactivate: true,
            },
            {
              type: "note",
              over: ["data_agent"],
              text: "Running regression on cost drivers",
            },
            {
              from: "data_agent",
              to: "orchestrator",
              label: "Logistics +22%, raw materials +14%",
              arrow: "response",
              deactivate: true,
              detail: {
                output: {
                  top_drivers: [
                    { category: "logistics", change: "+22%" },
                    { category: "raw_materials", change: "+14%" },
                    { category: "labor", change: "+3%" },
                  ],
                  margin_impact: "-4.2pp",
                },
              },
            },
          ],
        },
      ],
    },
    {
      type: "note",
      over: ["orchestrator"],
      text: "Merging external + internal findings",
    },
    {
      from: "orchestrator",
      to: "user",
      label: "Margin decline driven by logistics (+22%) and tariffs...",
      arrow: "response",
      detail: {
        output:
          "ACME Corp's margin decline of 4.2pp is primarily driven by: (1) logistics costs up 22%, linked to new tariff policies, (2) raw materials up 14% due to supply chain disruption. Public filings and news corroborate this — Reuters and the 10-Q both cite tariff exposure.",
        latency_ms: 6800,
        metadata: { model: "claude-opus-4-6-20260416", total_tokens: 4200 },
      },
    },
  ],
};

const flakyApiRecovery: TraceData = {
  title: "Flaky API Recovery",
  participants: [
    { id: "user", label: "User", type: "actor", role: "user" },
    { id: "agent", label: "Agent", type: "participant", role: "llm" },
    { id: "sec_api", label: "SEC API", type: "participant", role: "tool" },
    { id: "llm", label: "LLM", type: "participant", role: "llm" },
  ],
  steps: [
    {
      from: "user",
      to: "agent",
      label: "Summarize latest AAPL earnings report",
      arrow: "sync",
      detail: {
        input: "Summarize the latest earnings report for AAPL",
      },
    },
    {
      type: "loop",
      label: "Retry (max 3)",
      steps: [
        {
          from: "agent",
          to: "sec_api",
          label: 'fetch_sec_filing("AAPL", "10-Q")',
          arrow: "sync",
          activate: true,
          detail: {
            input: { ticker: "AAPL", filing_type: "10-Q", latest: true },
            output: { error: "503 Service Unavailable" },
            latency_ms: 1200,
          },
        },
        {
          type: "rect",
          color: "rgb(255, 230, 230)",
          steps: [
            {
              from: "sec_api",
              to: "agent",
              label: "503 Service Unavailable",
              arrow: "response",
              deactivate: true,
            },
            {
              type: "note",
              over: ["agent"],
              text: "Attempt failed, retrying...",
            },
          ],
        },
        {
          from: "agent",
          to: "sec_api",
          label: 'fetch_sec_filing("AAPL", "10-Q") - attempt 2',
          arrow: "sync",
          activate: true,
          detail: {
            input: { ticker: "AAPL", filing_type: "10-Q", latest: true },
            output: { error: "503 Service Unavailable" },
            latency_ms: 2400,
          },
        },
        {
          type: "rect",
          color: "rgb(255, 230, 230)",
          steps: [
            {
              from: "sec_api",
              to: "agent",
              label: "503 Service Unavailable",
              arrow: "response",
              deactivate: true,
            },
            {
              type: "note",
              over: ["agent"],
              text: "Attempt 2 failed, retrying...",
            },
          ],
        },
        {
          from: "agent",
          to: "sec_api",
          label: 'fetch_sec_filing("AAPL", "10-Q") - attempt 3',
          arrow: "sync",
          activate: true,
          detail: {
            input: { ticker: "AAPL", filing_type: "10-Q", latest: true },
            output: "Filing document (10-Q, 2026 Q1)",
            latency_ms: 890,
          },
        },
        {
          type: "rect",
          color: "rgb(230, 255, 230)",
          steps: [
            {
              from: "sec_api",
              to: "agent",
              label: "Filing document returned (success)",
              arrow: "response",
              deactivate: true,
            },
          ],
        },
      ],
    },
    {
      from: "agent",
      to: "llm",
      label: "Summarize this filing",
      arrow: "sync",
      activate: true,
      detail: {
        input: "Summarize the following SEC 10-Q filing for AAPL...",
        latency_ms: 2100,
        metadata: { model: "claude-sonnet-4-5-20250514", tokens: 1250 },
      },
    },
    {
      from: "llm",
      to: "agent",
      label: "Summary generated",
      arrow: "response",
      deactivate: true,
    },
    {
      from: "agent",
      to: "user",
      label: "AAPL Q1 2026 earnings summary: Revenue up 8%...",
      arrow: "response",
      detail: {
        output:
          "Apple reported Q1 2026 revenue of $124.3B, up 8% YoY. iPhone revenue grew 5%, while Services hit a record $25.2B...",
        latency_ms: 8900,
      },
    },
  ],
};

const ragPipeline: TraceData = {
  title: "RAG Pipeline",
  participants: [
    { id: "user", label: "User", type: "actor", role: "user" },
    { id: "agent", label: "Agent", type: "participant", role: "llm" },
    { id: "embeddings", label: "Embeddings API", type: "participant", role: "tool" },
    { id: "vectordb", label: "Vector DB", type: "database" },
    { id: "reranker", label: "Reranker", type: "participant", role: "tool" },
    { id: "llm", label: "LLM", type: "participant", role: "llm" },
  ],
  steps: [
    {
      from: "user",
      to: "agent",
      label: "What is our refund policy for enterprise customers?",
      arrow: "sync",
      detail: {
        input: "What is our refund policy for enterprise customers?",
      },
    },
    {
      from: "agent",
      to: "embeddings",
      label: 'embed_query("refund policy enterprise")',
      arrow: "sync",
      activate: true,
      detail: {
        input: { text: "refund policy enterprise", model: "text-embedding-3-small" },
        output: { dimensions: 1536 },
        latency_ms: 45,
      },
    },
    {
      from: "embeddings",
      to: "agent",
      label: "Embedding vector (1536d)",
      arrow: "response",
      deactivate: true,
    },
    {
      from: "agent",
      to: "vectordb",
      label: "vector_search(vector, top_k=10)",
      arrow: "sync",
      activate: true,
      detail: {
        input: { vector: "[0.023, -0.041, ...]", top_k: 10, namespace: "docs" },
        output: {
          chunks: [
            "Enterprise Refund Policy v2.3",
            "Service Level Agreement - Enterprise",
            "Billing FAQ - Enterprise Tier",
            "... 7 more chunks",
          ],
        },
        latency_ms: 23,
      },
    },
    {
      from: "vectordb",
      to: "agent",
      label: "10 candidate chunks returned",
      arrow: "response",
      deactivate: true,
    },
    {
      type: "note",
      over: ["agent"],
      text: "10 chunks retrieved, sending to reranker",
    },
    {
      from: "agent",
      to: "reranker",
      label: "rerank(query, 10 chunks)",
      arrow: "sync",
      activate: true,
      detail: {
        input: { query: "refund policy enterprise", num_chunks: 10 },
        output: {
          top_3: [
            { title: "Enterprise Refund Policy v2.3", score: 0.94 },
            { title: "SLA - Enterprise", score: 0.81 },
            { title: "Billing FAQ", score: 0.73 },
          ],
        },
        latency_ms: 110,
      },
    },
    {
      from: "reranker",
      to: "agent",
      label: "Top 3 chunks selected",
      arrow: "response",
      deactivate: true,
    },
    {
      type: "note",
      over: ["agent"],
      text: "Constructing prompt with retrieved context",
    },
    {
      from: "agent",
      to: "llm",
      label: "Generate answer with context",
      arrow: "sync",
      activate: true,
      detail: {
        input: "You are a helpful assistant. Use the following context to answer...\n\n[Context: 3 chunks]\n\nQuestion: What is our refund policy for enterprise customers?",
        latency_ms: 1800,
        metadata: { model: "claude-sonnet-4-5-20250514", input_tokens: 2100, output_tokens: 156 },
      },
    },
    {
      from: "llm",
      to: "agent",
      label: "Answer generated",
      arrow: "response",
      deactivate: true,
    },
    {
      from: "agent",
      to: "user",
      label: "Enterprise customers can request a full refund within 90 days...",
      arrow: "response",
      detail: {
        output: "Enterprise customers can request a full refund within 90 days of purchase. After 90 days, a prorated refund is available based on remaining contract term. Contact your account manager to initiate.",
        latency_ms: 2200,
      },
    },
  ],
};

const humanInTheLoop: TraceData = {
  title: "Financial Transfer with Approval",
  participants: [
    { id: "user", label: "User", type: "actor", role: "user" },
    { id: "agent", label: "Agent", type: "participant", role: "llm" },
    { id: "bank_api", label: "Banking API", type: "participant", role: "tool" },
    { id: "reviewer", label: "Human Reviewer", type: "actor", role: "human-reviewer" },
  ],
  steps: [
    {
      from: "user",
      to: "agent",
      label: "Transfer $5,000 from checking to savings",
      arrow: "sync",
      detail: {
        input: "Transfer $5,000 from checking to savings",
      },
    },
    {
      type: "note",
      over: ["agent"],
      text: "Identified as financial transaction",
    },
    {
      from: "agent",
      to: "bank_api",
      label: "validate_accounts(checking, savings)",
      arrow: "sync",
      activate: true,
      detail: {
        input: { accounts: ["checking", "savings"], user_id: "usr_12345" },
        output: { checking: { valid: true, balance: 12450.00 }, savings: { valid: true, balance: 3200.00 } },
        latency_ms: 89,
      },
    },
    {
      from: "bank_api",
      to: "agent",
      label: "Both accounts valid",
      arrow: "response",
      deactivate: true,
    },
    {
      type: "note",
      over: ["agent"],
      text: "$5,000 exceeds auto-approval threshold ($1,000)",
    },
    {
      type: "critical",
      label: "Human approval required",
      steps: [
        {
          from: "agent",
          to: "reviewer",
          label: "Approve transfer: $5,000 checking → savings?",
          arrow: "sync",
          activate: true,
          detail: {
            input: {
              action: "transfer",
              amount: 5000,
              from_account: "checking (***1234)",
              to_account: "savings (***5678)",
              reason: "Amount exceeds auto-approval threshold of $1,000",
            },
          },
        },
        {
          from: "reviewer",
          to: "agent",
          label: "Approved",
          arrow: "response",
          deactivate: true,
          detail: {
            output: { decision: "approved", reviewer: "ops-team", timestamp: "2026-03-16T14:23:00Z" },
            latency_ms: 45000,
          },
        },
      ],
    },
    {
      from: "agent",
      to: "bank_api",
      label: "execute_transfer(checking, savings, 5000)",
      arrow: "sync",
      activate: true,
      detail: {
        input: { from: "checking", to: "savings", amount: 5000, approval_id: "apr_98765" },
        output: { confirmation: "TX-98765", new_checking_balance: 7450.00, new_savings_balance: 8200.00 },
        latency_ms: 230,
      },
    },
    {
      type: "rect",
      color: "rgb(230, 255, 230)",
      steps: [
        {
          from: "bank_api",
          to: "agent",
          label: "Transfer complete: TX-98765",
          arrow: "response",
          deactivate: true,
        },
      ],
    },
    {
      from: "agent",
      to: "user",
      label: "Transfer complete. Confirmation: TX-98765",
      arrow: "response",
      detail: {
        output: "Your transfer of $5,000 from checking (***1234) to savings (***5678) is complete. Confirmation number: TX-98765.",
        latency_ms: 46500,
      },
    },
  ],
};

const multiTurnBooking: TraceData = {
  title: "Multi-Turn Flight Booking",
  participants: [
    { id: "user", label: "User", type: "actor", role: "user" },
    { id: "agent", label: "Agent", type: "participant", role: "llm" },
    { id: "flight_api", label: "Flight API", type: "participant", role: "tool" },
  ],
  steps: [
    {
      type: "divider",
      label: "Turn 1 - Search",
    },
    {
      from: "user",
      to: "agent",
      label: "Find me flights from SFO to JFK next Friday",
      arrow: "sync",
      detail: {
        input: "Find me flights from SFO to JFK next Friday",
      },
    },
    {
      from: "agent",
      to: "flight_api",
      label: "search_flights(SFO, JFK, 2026-03-20)",
      arrow: "sync",
      activate: true,
      detail: {
        input: { origin: "SFO", destination: "JFK", date: "2026-03-20", class: "economy" },
        output: {
          results: [
            { flight: "UA235", depart: "06:00", arrive: "14:35", price: 189 },
            { flight: "DL418", depart: "08:30", arrive: "17:10", price: 224 },
            { flight: "AA91", depart: "11:00", arrive: "19:25", price: 199 },
            { flight: "JB524", depart: "14:15", arrive: "22:50", price: 172 },
            { flight: "UA891", depart: "19:00", arrive: "03:20", price: 205 },
          ],
        },
        latency_ms: 450,
      },
    },
    {
      from: "flight_api",
      to: "agent",
      label: "5 flights found",
      arrow: "response",
      deactivate: true,
    },
    {
      from: "agent",
      to: "user",
      label: "Here are 3 options: UA235 $189, DL418 $224, AA91 $199",
      arrow: "response",
      detail: {
        output: "I found 5 flights for March 20. Here are the top 3:\n1. UA235 — Departs 6:00 AM, arrives 2:35 PM — $189\n2. AA91 — Departs 11:00 AM, arrives 7:25 PM — $199\n3. JB524 — Departs 2:15 PM, arrives 10:50 PM — $172",
        metadata: { model: "claude-sonnet-4-5-20250514", tokens: 92 },
      },
    },
    {
      type: "divider",
      label: "Turn 2 - Book",
    },
    {
      from: "user",
      to: "agent",
      label: "Book the cheapest one",
      arrow: "sync",
      detail: {
        input: "Book the cheapest one",
      },
    },
    {
      type: "note",
      over: ["agent"],
      text: "Context from Turn 1: cheapest = JB524 at $172",
    },
    {
      from: "agent",
      to: "flight_api",
      label: "book_flight(JB524, passenger=current_user)",
      arrow: "sync",
      activate: true,
      detail: {
        input: { flight_id: "JB524", passenger: "current_user", date: "2026-03-20" },
        output: { confirmation: "ABC123", seat: "14A", gate: "B22" },
        latency_ms: 1200,
      },
    },
    {
      from: "flight_api",
      to: "agent",
      label: "Booked: PNR ABC123",
      arrow: "response",
      deactivate: true,
    },
    {
      from: "agent",
      to: "user",
      label: "Booked JB524 for $172. Confirmation: ABC123",
      arrow: "response",
      detail: {
        output: "Done! I booked JetBlue flight 524 departing SFO at 2:15 PM on March 20, arriving JFK at 10:50 PM. Price: $172. Your confirmation code is ABC123, seat 14A, gate B22.",
        latency_ms: 1800,
      },
    },
  ],
};

export const templates: Template[] = [
  {
    id: "weather-lookup",
    name: "Weather Lookup",
    description: "Parallel tool calls",
    data: weatherLookup,
  },
  {
    id: "customer-support",
    name: "Customer Support Router",
    description: "Parallel sub-agent delegation",
    data: customerSupportRouter,
  },
  {
    id: "research-agent",
    name: "Deep Research Agent",
    description: "Nested parallel sub-agents with tool calls",
    data: researchAgent,
  },
  {
    id: "rag-pipeline",
    name: "RAG Pipeline",
    description: "Retrieval, reranking, generation",
    data: ragPipeline,
  },
  {
    id: "human-in-the-loop",
    name: "Financial Transfer",
    description: "Human-in-the-loop approval gate",
    data: humanInTheLoop,
  },
  {
    id: "multi-turn-booking",
    name: "Multi-Turn Booking",
    description: "Multi-turn conversation with context",
    data: multiTurnBooking,
  },
  {
    id: "flaky-api",
    name: "Flaky API Recovery",
    description: "Retry loop with error recovery",
    data: flakyApiRecovery,
  },
];
