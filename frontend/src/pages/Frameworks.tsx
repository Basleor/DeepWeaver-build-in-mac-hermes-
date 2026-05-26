import { useState } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Input, Textarea } from "@/components/Input";
import { generateFrameworks, type Framework } from "@/api/frameworks";

export function Frameworks() {
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [frameworks, setFrameworks] = useState<Framework[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) return;
    setLoading(true);
    const result = await generateFrameworks(idea.trim());
    setFrameworks(result.frameworks);
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">表达框架生成器</h2>
        <p className="text-gray-500 mt-1">输入你的初始想法，AI 为你推荐个性化的表达框架</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            label="你的想法或主题"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="输入你想表达的核心想法、观点或主题..."
            rows={4}
          />
          <Button type="submit" disabled={loading || !idea.trim()}>
            {loading ? "生成中..." : "生成表达框架"}
          </Button>
        </form>
      </Card>

      {frameworks.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">推荐框架</h3>
          {frameworks.map((fw, i) => (
            <Card key={i}>
              <h4 className="font-semibold text-primary-700 text-lg">{fw.name}</h4>
              <p className="text-sm text-gray-500 mt-1">{fw.description}</p>
              <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="font-medium text-gray-700">结构大纲</span>
                  <p className="text-gray-500 whitespace-pre-wrap mt-1">{fw.structure}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">语气风格</span>
                  <p className="text-gray-500 mt-1">{fw.tone}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-700">适用性</span>
                  <p className="text-gray-500 mt-1">{fw.suitability}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
