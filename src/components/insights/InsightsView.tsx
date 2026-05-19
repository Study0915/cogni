import { useState, useEffect } from "react";

interface InsightSummary {
  total_items: number;
  total_chunks: number;
  total_entities: number;
  total_relations: number;
  content_types: Record<string, number>;
  recent_activity: Array<{
    id: string;
    title: string;
    type: string;
    created_at: string;
  }>;
  top_entities: Array<{
    id: string;
    name: string;
    type: string;
    mentions: number;
  }>;
}

interface KnowledgeGap {
  topic: string;
  description: string;
  suggested_action: string;
}

interface Recommendation {
  type: string;
  title: string;
  description: string;
  priority: string;
}

export function InsightsView() {
  const [summary, setSummary] = useState<InsightSummary | null>(null);
  const [gaps, setGaps] = useState<KnowledgeGap[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInsights();
  }, []);

  const loadInsights = async () => {
    try {
      const [summaryRes, gapsRes, recsRes] = await Promise.all([
        fetch("http://127.0.0.1:8000/api/insights/summary"),
        fetch("http://127.0.0.1:8000/api/insights/gaps"),
        fetch("http://127.0.0.1:8000/api/insights/recommendations"),
      ]);

      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setSummary(data);
      } else {
        setSummary(getMockSummary());
      }

      if (gapsRes.ok) {
        const data = await gapsRes.json();
        setGaps(data);
      } else {
        setGaps(getMockGaps());
      }

      if (recsRes.ok) {
        const data = await recsRes.json();
        setRecommendations(data);
      } else {
        setRecommendations(getMockRecommendations());
      }
    } catch (error) {
      setSummary(getMockSummary());
      setGaps(getMockGaps());
      setRecommendations(getMockRecommendations());
    } finally {
      setLoading(false);
    }
  };

  const getMockSummary = (): InsightSummary => ({
    total_items: 42,
    total_chunks: 156,
    total_entities: 89,
    total_relations: 134,
    content_types: { pdf: 18, markdown: 15, code: 9 },
    recent_activity: [
      { id: "1", title: "Machine Learning Fundamentals", type: "pdf", created_at: "2026-05-15T10:00:00Z" },
      { id: "2", title: "Neural Networks Research", type: "pdf", created_at: "2026-05-14T15:30:00Z" },
      { id: "3", title: "Python Data Analysis", type: "markdown", created_at: "2026-05-12T09:00:00Z" },
    ],
    top_entities: [
      { id: "1", name: "Machine Learning", type: "concept", mentions: 15 },
      { id: "2", name: "Neural Networks", type: "concept", mentions: 12 },
      { id: "3", name: "Python", type: "concept", mentions: 10 },
      { id: "4", name: "Deep Learning", type: "concept", mentions: 8 },
      { id: "5", name: "TensorFlow", type: "concept", mentions: 6 },
    ],
  });

  const getMockGaps = (): KnowledgeGap[] => [
    { topic: "Advanced Topics", description: "Consider exploring more advanced concepts", suggested_action: "Add research papers or technical articles" },
    { topic: "Practical Applications", description: "More real-world examples could strengthen your knowledge", suggested_action: "Add case studies or project documentation" },
  ];

  const getMockRecommendations = (): Recommendation[] => [
    { type: "balance", title: "Add Personal Notes", description: "You have many PDFs but few personal notes. Consider writing summaries.", priority: "high" },
    { type: "explore", title: "Explore Key Figures", description: "Consider adding biographies or papers by influential researchers.", priority: "medium" },
  ];

  const getFileIcon = (type: string) => {
    const icons: Record<string, string> = { pdf: "📄", markdown: "📝", code: "🐍" };
    return icons[type] || "📎";
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      high: "var(--cogni-synapse-pink)",
      medium: "var(--cogni-synapse-cyan)",
      low: "var(--cogni-text-muted)",
    };
    return colors[priority] || "var(--cogni-text-muted)";
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  if (loading) {
    return (
      <div className="animate-fadeIn">
        <div className="mb-8">
          <h2 className="text-3xl font-bold gradient-text mb-2" style={{ fontFamily: "var(--font-display)" }}>
            Knowledge Insights
          </h2>
          <p style={{ color: "var(--cogni-text-secondary)" }}>Loading insights...</p>
        </div>
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-6 rounded-xl thinking-gradient" style={{ height: "100px" }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold gradient-text mb-2" style={{ fontFamily: "var(--font-display)" }}>
          Knowledge Insights
        </h2>
        <p style={{ color: "var(--cogni-text-secondary)" }}>
          Understand your knowledge base and discover areas for growth.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total Items"
          value={summary?.total_items || 0}
          color="var(--cogni-synapse-cyan)"
          icon="📚"
        />
        <StatCard
          label="Text Chunks"
          value={summary?.total_chunks || 0}
          color="var(--cogni-synapse-purple)"
          icon="📝"
        />
        <StatCard
          label="Entities"
          value={summary?.total_entities || 0}
          color="var(--cogni-synapse-green)"
          icon="🔗"
        />
        <StatCard
          label="Relations"
          value={summary?.total_relations || 0}
          color="var(--cogni-synapse-pink)"
          icon="🕸️"
        />
      </div>

      {/* Content Distribution */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        <div className="p-6 rounded-xl" style={{ background: "var(--cogni-bg-surface)", border: "1px solid var(--cogni-border)" }}>
          <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
            Content Distribution
          </h3>
          <div className="space-y-3">
            {Object.entries(summary?.content_types || {}).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>{getFileIcon(type)}</span>
                  <span className="capitalize" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
                    {type}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-32 h-2 rounded-full overflow-hidden" style={{ background: "var(--cogni-bg-elevated)" }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(count / (summary?.total_items || 1)) * 100}%`,
                        background: "linear-gradient(90deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))",
                      }}
                    />
                  </div>
                  <span className="text-sm" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
                    {count}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-xl" style={{ background: "var(--cogni-bg-surface)", border: "1px solid var(--cogni-border)" }}>
          <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
            Top Entities
          </h3>
          <div className="space-y-3">
            {(summary?.top_entities || []).slice(0, 5).map((entity, index) => (
              <div key={entity.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
                    #{index + 1}
                  </span>
                  <span style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
                    {entity.name}
                  </span>
                </div>
                <span className="text-sm px-2 py-0.5 rounded-full" style={{ background: "rgba(168, 85, 247, 0.1)", color: "var(--cogni-synapse-purple)", fontFamily: "var(--font-mono)" }}>
                  {entity.mentions} mentions
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="p-6 rounded-xl mb-8" style={{ background: "var(--cogni-bg-surface)", border: "1px solid var(--cogni-border)" }}>
        <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
          Recent Activity
        </h3>
        <div className="space-y-3">
          {(summary?.recent_activity || []).map((item) => (
            <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "var(--cogni-bg-elevated)" }}>
              <span className="text-xl">{getFileIcon(item.type)}</span>
              <div className="flex-1">
                <p style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>{item.title}</p>
                <p className="text-sm" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
                  {formatDate(item.created_at)}
                </p>
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "rgba(0, 212, 255, 0.1)", color: "var(--cogni-synapse-cyan)", fontFamily: "var(--font-mono)" }}>
                {item.type}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Knowledge Gaps */}
      <div className="p-6 rounded-xl mb-8" style={{ background: "var(--cogni-bg-surface)", border: "1px solid var(--cogni-border)" }}>
        <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
          Knowledge Gaps
        </h3>
        <div className="space-y-4">
          {gaps.map((gap, index) => (
            <div key={index} className="p-4 rounded-lg" style={{ background: "var(--cogni-bg-elevated)", borderLeft: "3px solid var(--cogni-synapse-pink)" }}>
              <h4 className="font-medium mb-1" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
                {gap.topic}
              </h4>
              <p className="text-sm mb-2" style={{ color: "var(--cogni-text-secondary)" }}>
                {gap.description}
              </p>
              <p className="text-sm" style={{ color: "var(--cogni-synapse-cyan)" }}>
                💡 {gap.suggested_action}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div className="p-6 rounded-xl" style={{ background: "var(--cogni-bg-surface)", border: "1px solid var(--cogni-border)" }}>
        <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
          Recommendations
        </h3>
        <div className="space-y-4">
          {recommendations.map((rec, index) => (
            <div key={index} className="flex items-start gap-3 p-4 rounded-lg" style={{ background: "var(--cogni-bg-elevated)" }}>
              <div className="w-2 h-2 rounded-full mt-2" style={{ background: getPriorityColor(rec.priority) }} />
              <div>
                <h4 className="font-medium mb-1" style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}>
                  {rec.title}
                </h4>
                <p className="text-sm" style={{ color: "var(--cogni-text-secondary)" }}>
                  {rec.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  return (
    <div className="p-6 rounded-xl" style={{ background: "var(--cogni-bg-surface)", border: "1px solid var(--cogni-border)" }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${color}20`, color, fontFamily: "var(--font-mono)" }}>
          {label}
        </span>
      </div>
      <p className="text-3xl font-bold" style={{ color, fontFamily: "var(--font-mono)" }}>
        {value}
      </p>
    </div>
  );
}
