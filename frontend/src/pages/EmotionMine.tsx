import { useState } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { mineEmotion, type Question, type EmotionDimension } from "@/api/emotion";

export function EmotionMine() {
  const [keywords, setKeywords] = useState("");
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [emotions, setEmotions] = useState<EmotionDimension[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keywords.trim()) return;
    setLoading(true);
    const result = await mineEmotion(keywords.trim());
    setQuestions(result.guiding_questions);
    setEmotions(result.emotion_dimensions);
    setLoading(false);
  };

  const intensityColor = (v: number) => {
    if (v >= 7) return "bg-red-500";
    if (v >= 4) return "bg-amber-500";
    return "bg-blue-500";
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">深层感受挖掘</h2>
        <p className="text-gray-500 mt-1">通过 AI 引导，探索写作中未表达的情感层面</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="关键词或句子"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="输入一个词或一句话，如：故乡、离别、成长的代价..."
          />
          <Button type="submit" disabled={loading || !keywords.trim()}>
            {loading ? "分析中..." : "挖掘深层感受"}
          </Button>
        </form>
      </Card>

      {emotions.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-3">情感温度计</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {emotions.map((em) => (
              <Card key={em.name}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-gray-800">{em.name}</span>
                  <span className="text-sm text-gray-400">{em.intensity}/10</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${intensityColor(em.intensity)}`}
                    style={{ width: `${em.intensity * 10}%` }}
                  />
                </div>
                <p className="text-sm text-gray-500 mt-2">{em.description}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {questions.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-3">引导性问题</h3>
          <div className="space-y-3">
            {questions.map((q, i) => (
              <Card key={i}>
                <div className="flex items-start gap-3">
                  <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium shrink-0 mt-0.5">
                    {q.dimension}
                  </span>
                  <div>
                    <p className="font-medium text-gray-800">{q.question}</p>
                    <p className="text-sm text-gray-500 mt-1">{q.guidance}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
