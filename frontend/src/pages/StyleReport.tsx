import { useEffect, useState } from "react";
import { Card } from "@/components/Card";
import { analyzeStyle, type StyleReport } from "@/api/style";

export function StyleReportPage() {
  const [report, setReport] = useState<StyleReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyzeStyle()
      .then(setReport)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-gray-400">分析中...</p>;
  if (!report) return <p className="text-gray-400">无法加载分析报告</p>;

  const freqColor: Record<string, string> = {
    high: "bg-primary-500",
    medium: "bg-primary-300",
    low: "bg-gray-300",
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">表达特质分析</h2>
        <p className="text-gray-500 mt-1">{report.overall_style_summary}</p>
      </div>

      {/* Emotional Spectrum */}
      <Card>
        <h3 className="font-semibold text-gray-800 mb-3">情感光谱</h3>
        <div className="flex items-center gap-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-primary-600">{report.emotional_spectrum.dominant_emotion}</div>
            <div className="text-xs text-gray-400 mt-1">主导情感</div>
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap gap-2">
              {report.emotional_spectrum.secondary_emotions.map((e) => (
                <span key={e} className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-sm">{e}</span>
              ))}
            </div>
            <p className="text-sm text-gray-500 mt-2">情感广度：{report.emotional_spectrum.emotional_range === "wide" ? "广泛" : report.emotional_spectrum.emotional_range === "narrow" ? "集中" : "适中"}</p>
          </div>
        </div>
      </Card>

      {/* Vocabulary */}
      <Card>
        <h3 className="font-semibold text-gray-800 mb-3">词汇偏好</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report.vocabulary_preferences.map((vp, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="font-medium text-gray-800 w-24 truncate">{vp.word}</span>
              <span className={`w-2 h-2 rounded-full ${freqColor[vp.frequency] || "bg-gray-300"}`} />
              <span className="text-sm text-gray-500">{vp.category}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Sentence Patterns */}
      <Card>
        <h3 className="font-semibold text-gray-800 mb-3">句式结构</h3>
        <div className="space-y-3">
          {report.sentence_patterns.map((sp, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                sp.usage_frequency === "high" ? "bg-primary-100 text-primary-700" : "bg-gray-100 text-gray-600"
              }`}>
                {sp.pattern}
              </span>
              <p className="text-sm text-gray-600">{sp.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Rhetorical Devices */}
      {report.rhetorical_devices.length > 0 && (
        <Card>
          <h3 className="font-semibold text-gray-800 mb-3">修辞手法</h3>
          <div className="space-y-3">
            {report.rhetorical_devices.map((rd, i) => (
              <div key={i}>
                <h4 className="font-medium text-gray-700">{rd.device}</h4>
                <p className="text-sm text-gray-500">{rd.description}</p>
                {rd.examples.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {rd.examples.map((ex, j) => (
                      <span key={j} className="px-2 py-0.5 bg-gray-50 text-gray-600 rounded text-xs">「{ex}」</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Evolution Timeline */}
      {report.evolution_timeline.length > 0 && (
        <Card>
          <h3 className="font-semibold text-gray-800 mb-3">表达进化</h3>
          <div className="space-y-3">
            {report.evolution_timeline.map((ep, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-primary-500 mt-1.5 shrink-0" />
                <div>
                  <p className="font-medium text-gray-700">{ep.period}</p>
                  <p className="text-sm text-gray-500">{ep.observation}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
