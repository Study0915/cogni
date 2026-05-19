import { useState, useEffect } from "react";

interface TimelineItem {
  id: string;
  title: string;
  type: string;
  created_at: string;
  summary?: string;
}

export function TimelineView() {
  const [items, setItems] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  useEffect(() => {
    loadTimelineData();
  }, []);

  const loadTimelineData = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/items");
      if (response.ok) {
        const data = await response.json();
        setItems(data);
      } else {
        // Use mock data
        setItems(getMockTimelineData());
      }
    } catch (error) {
      setItems(getMockTimelineData());
    } finally {
      setLoading(false);
    }
  };

  const getMockTimelineData = (): TimelineItem[] => [
    {
      id: "1",
      title: "Machine Learning Fundamentals",
      type: "pdf",
      created_at: "2026-05-15T10:00:00Z",
      summary: "Introduction to ML concepts and algorithms",
    },
    {
      id: "2",
      title: "Neural Networks Research Paper",
      type: "pdf",
      created_at: "2026-05-14T15:30:00Z",
      summary: "Deep learning architectures and applications",
    },
    {
      id: "3",
      title: "Python Data Analysis Notes",
      type: "markdown",
      created_at: "2026-05-12T09:00:00Z",
      summary: "Pandas, NumPy, and data visualization",
    },
    {
      id: "4",
      title: "TensorFlow Tutorial Code",
      type: "code",
      created_at: "2026-05-10T14:00:00Z",
      summary: "Building neural networks with TensorFlow",
    },
    {
      id: "5",
      title: "Deep Learning Book Notes",
      type: "markdown",
      created_at: "2026-05-08T11:00:00Z",
      summary: "Key concepts from Goodfellow et al.",
    },
    {
      id: "6",
      title: "Computer Vision Project",
      type: "code",
      created_at: "2026-05-05T16:00:00Z",
      summary: "Image classification with CNNs",
    },
  ];

  const getFileIcon = (type: string) => {
    const icons: Record<string, string> = {
      pdf: "📄",
      markdown: "📝",
      code: "🐍",
      web: "🌐",
      audio: "🎵",
      image: "🖼️",
    };
    return icons[type] || "📎";
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const groupByMonth = (items: TimelineItem[]) => {
    const groups: Record<string, TimelineItem[]> = {};
    items.forEach((item) => {
      const date = new Date(item.created_at);
      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;
      if (!groups[monthKey]) {
        groups[monthKey] = [];
      }
      groups[monthKey].push(item);
    });
    return groups;
  };

  const getMonthName = (monthKey: string) => {
    const [year, month] = monthKey.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const groupedItems = groupByMonth(items);
  const months = Object.keys(groupedItems).sort().reverse();

  if (loading) {
    return (
      <div className="animate-fadeIn">
        <div className="mb-8">
          <h2
            className="text-3xl font-bold gradient-text mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Timeline
          </h2>
          <p style={{ color: "var(--cogni-text-secondary)" }}>Loading...</p>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-6 rounded-xl thinking-gradient"
              style={{ height: "100px" }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="mb-8">
        <h2
          className="text-3xl font-bold gradient-text mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Timeline
        </h2>
        <p style={{ color: "var(--cogni-text-secondary)" }}>
          Your knowledge acquisition journey over time.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div
          className="p-4 rounded-xl"
          style={{
            background: "var(--cogni-bg-surface)",
            border: "1px solid var(--cogni-border)",
          }}
        >
          <p
            className="text-sm"
            style={{ color: "var(--cogni-text-muted)" }}
          >
            Total Items
          </p>
          <p
            className="text-2xl font-bold"
            style={{
              color: "var(--cogni-synapse-cyan)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {items.length}
          </p>
        </div>
        <div
          className="p-4 rounded-xl"
          style={{
            background: "var(--cogni-bg-surface)",
            border: "1px solid var(--cogni-border)",
          }}
        >
          <p
            className="text-sm"
            style={{ color: "var(--cogni-text-muted)" }}
          >
            Months Active
          </p>
          <p
            className="text-2xl font-bold"
            style={{
              color: "var(--cogni-synapse-purple)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {months.length}
          </p>
        </div>
        <div
          className="p-4 rounded-xl"
          style={{
            background: "var(--cogni-bg-surface)",
            border: "1px solid var(--cogni-border)",
          }}
        >
          <p
            className="text-sm"
            style={{ color: "var(--cogni-text-muted)" }}
          >
            This Month
          </p>
          <p
            className="text-2xl font-bold"
            style={{
              color: "var(--cogni-synapse-green)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {groupedItems[months[0]]?.length || 0}
          </p>
        </div>
      </div>

      {/* Timeline */}
      <div className="relative">
        {/* Timeline line */}
        <div
          className="absolute left-8 top-0 bottom-0 w-px"
          style={{ background: "var(--cogni-border)" }}
        />

        {months.map((month) => (
          <div key={month} className="mb-8">
            {/* Month header */}
            <button
              onClick={() =>
                setSelectedMonth(selectedMonth === month ? null : month)
              }
              className="flex items-center gap-4 mb-4 relative z-10"
            >
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{
                  background:
                    selectedMonth === month
                      ? "linear-gradient(135deg, var(--cogni-synapse-cyan), var(--cogni-synapse-purple))"
                      : "var(--cogni-bg-surface)",
                  border: "1px solid var(--cogni-border)",
                }}
              >
                <span
                  className="text-2xl font-bold"
                  style={{
                    color:
                      selectedMonth === month
                        ? "white"
                        : "var(--cogni-text-primary)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {getMonthName(month).split(" ")[0].substring(0, 3)}
                </span>
              </div>
              <div>
                <h3
                  className="text-lg font-semibold"
                  style={{
                    color: "var(--cogni-text-primary)",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  {getMonthName(month)}
                </h3>
                <p
                  className="text-sm"
                  style={{
                    color: "var(--cogni-text-muted)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {groupedItems[month].length} items
                </p>
              </div>
            </button>

            {/* Items */}
            {(selectedMonth === month || selectedMonth === null) && (
              <div className="ml-20 space-y-3">
                {groupedItems[month].map((item, index) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl hover-lift cursor-pointer animate-fadeIn"
                    style={{
                      background: "var(--cogni-bg-surface)",
                      border: "1px solid var(--cogni-border)",
                      animationDelay: `${index * 50}ms`,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor =
                        "var(--cogni-synapse-cyan)";
                      e.currentTarget.style.boxShadow =
                        "0 0 20px rgba(0, 212, 255, 0.1)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor =
                        "var(--cogni-border)";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-xl">
                        {getFileIcon(item.type)}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4
                            className="font-medium"
                            style={{
                              color: "var(--cogni-text-primary)",
                              fontFamily: "var(--font-display)",
                            }}
                          >
                            {item.title}
                          </h4>
                          <span
                            className="text-xs"
                            style={{
                              color: "var(--cogni-text-muted)",
                              fontFamily: "var(--font-mono)",
                            }}
                          >
                            {formatTime(item.created_at)}
                          </span>
                        </div>
                        {item.summary && (
                          <p
                            className="text-sm mt-1"
                            style={{ color: "var(--cogni-text-secondary)" }}
                          >
                            {item.summary}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <span
                            className="text-xs px-2 py-0.5 rounded-full"
                            style={{
                              background: "rgba(0, 212, 255, 0.1)",
                              color: "var(--cogni-synapse-cyan)",
                              fontFamily: "var(--font-mono)",
                            }}
                          >
                            {item.type}
                          </span>
                          <span
                            className="text-xs"
                            style={{
                              color: "var(--cogni-text-muted)",
                              fontFamily: "var(--font-mono)",
                            }}
                          >
                            {formatDate(item.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Empty state */}
      {items.length === 0 && (
        <div className="text-center py-12">
          <svg
            width="64"
            height="64"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--cogni-text-muted)"
            strokeWidth="1"
            className="mx-auto mb-4"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <p style={{ color: "var(--cogni-text-muted)" }}>
            No knowledge items yet. Add some files to see your timeline.
          </p>
        </div>
      )}
    </div>
  );
}
