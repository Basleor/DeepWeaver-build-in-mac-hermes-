import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Textarea } from "@/components/Input";
import { useToast } from "@/components/Toast";
import {
  fetchWritings,
  fetchWriting,
  createWriting,
  updateWriting,
  deleteWriting,
  guardWriting,
  type Writing,
  type GuardResponse,
} from "@/api/writing";
import { fetchVersions, createVersion, type WritingVersion } from "@/api/versions";
import { fetchAnchors, type Anchor } from "@/api/anchors";

export function WritingWorkspace() {
  const toast = useToast();
  const [writings, setWritings] = useState<Writing[]>([]);
  const [anchors, setAnchors] = useState<Anchor[]>([]);
  const [selected, setSelected] = useState<Writing | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [guardResult, setGuardResult] = useState<GuardResponse | null>(null);
  const [guardLoading, setGuardLoading] = useState(false);
  const [versions, setVersions] = useState<WritingVersion[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [linkedAnchorIds, setLinkedAnchorIds] = useState<string[]>([]);
  const [showAnchorPicker, setShowAnchorPicker] = useState(false);

  const refreshList = useCallback(async () => {
    const list = await fetchWritings();
    setWritings(list);
  }, []);

  useEffect(() => {
    refreshList();
    fetchAnchors().then(setAnchors);
  }, [refreshList]);

  const selectWriting = useCallback(async (w: Writing) => {
    setSelected(w);
    setTitle(w.title);
    setContent(w.content);
    setLinkedAnchorIds(w.anchor_ids || []);
    setGuardResult(null);
    setShowVersions(false);
  }, []);

  const handleNew = () => {
    setSelected(null);
    setTitle("");
    setContent("");
    setLinkedAnchorIds([]);
    setGuardResult(null);
    setShowVersions(false);
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (selected) {
        const updated = await updateWriting(selected.id, {
          title: title.trim(),
          content,
          anchor_ids: linkedAnchorIds,
        });
        setSelected(updated);
        toast.success("保存成功（Saved）");
      } else {
        const created = await createWriting({
          title: title.trim(),
          content,
          anchor_ids: linkedAnchorIds,
        });
        setSelected(created);
        toast.success("创建成功（Created）");
      }
      await refreshList();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "保存失败";
      toast.error(`保存失败: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected || !confirm(`确定要删除「${selected.title}」吗？`)) return;
    try {
      await deleteWriting(selected.id);
      setSelected(null);
      setTitle("");
      setContent("");
      setLinkedAnchorIds([]);
      setGuardResult(null);
      toast.success("已删除（Deleted）");
      await refreshList();
    } catch (err: unknown) {
      toast.error("删除失败（Delete failed）");
    }
  };

  const handleGuard = async () => {
    if (!content.trim()) return;
    setGuardLoading(true);
    try {
      const result = await guardWriting(content);
      setGuardResult(result);
    } catch (err: unknown) {
      toast.error("AI 守护分析失败（Guard analysis failed）");
    } finally {
      setGuardLoading(false);
    }
  };

  const handleSaveVersion = async () => {
    if (!selected) return;
    try {
      await createVersion(selected.id);
      const vs = await fetchVersions(selected.id);
      setVersions(vs);
      setShowVersions(true);
      toast.success("版本已保存（Version saved）");
    } catch {
      toast.error("版本保存失败（Version save failed）");
    }
  };

  const handleLoadVersions = async () => {
    if (!selected) return;
    try {
      setVersions(await fetchVersions(selected.id));
      setShowVersions(true);
    } catch {
      toast.error("加载版本历史失败（Failed to load versions）");
    }
  };

  const toggleAnchor = (id: string) => {
    setLinkedAnchorIds((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const linkedAnchors = anchors.filter((a) => linkedAnchorIds.includes(a.id));

  const suggestionLabel: Record<string, string> = {
    grammar: "语法优化",
    structure: "结构调整",
    expression: "表达增强",
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">写作空间</h2>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleNew}>新建</Button>
          <Button onClick={handleSave} disabled={saving || !title.trim()}>
            {saving ? "保存中..." : "保存"}
          </Button>
        </div>
      </div>

      <div className="flex gap-4 h-[calc(100vh-180px)]">
        {/* Writings list */}
        <div className="w-52 shrink-0 space-y-1 overflow-auto">
          {writings.map((w) => (
            <button
              key={w.id}
              onClick={() => selectWriting(w)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                selected?.id === w.id
                  ? "bg-primary-100 text-primary-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="font-medium truncate">{w.title}</div>
              <div className="text-xs text-gray-400">{new Date(w.updated_at).toLocaleDateString("zh-CN")}</div>
            </button>
          ))}
        </div>

        {/* Editor */}
        <div className="flex-1 space-y-3 overflow-auto">
          <input
            className="w-full text-xl font-bold px-3 py-2 border-0 border-b border-gray-200 focus:outline-none focus:border-primary-500 bg-transparent"
            placeholder="标题..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            label=""
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="开始写作..."
            rows={20}
            className="min-h-[300px]"
          />

          {/* Linked Anchors */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-400">关联锚点：</span>
            {linkedAnchors.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs cursor-pointer hover:bg-blue-100 transition-colors"
                onClick={() => toggleAnchor(a.id)}
                title="点击移除关联"
              >
                ⚓ {a.title} ✕
              </span>
            ))}
            <button
              onClick={() => setShowAnchorPicker(!showAnchorPicker)}
              className="px-2 py-0.5 text-xs text-primary-600 border border-dashed border-primary-300 rounded hover:bg-primary-50 transition-colors"
            >
              {showAnchorPicker ? "收起" : "+ 关联锚点"}
            </button>
          </div>

          {/* Anchor Picker Dropdown */}
          {showAnchorPicker && anchors.length > 0 && (
            <Card className="max-h-40 overflow-auto">
              <div className="space-y-1">
                {anchors.map((a) => {
                  const linked = linkedAnchorIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      onClick={() => toggleAnchor(a.id)}
                      className={`w-full text-left px-3 py-1.5 rounded text-sm transition-colors ${
                        linked
                          ? "bg-blue-50 text-blue-700"
                          : "text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      <span className="mr-2">{linked ? "✅" : "○"}</span>
                      {a.title}
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Action bar */}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={handleGuard} disabled={guardLoading || !content.trim()}>
              {guardLoading ? "守护分析中..." : "🛡️ AI 守护分析"}
            </Button>
            {selected && (
              <>
                <Button variant="ghost" onClick={handleSaveVersion} size="sm">保存版本</Button>
                <Button variant="ghost" onClick={handleLoadVersions} size="sm">版本历史</Button>
                <Button variant="ghost" onClick={handleDelete} size="sm" className="text-red-500 hover:text-red-700">删除</Button>
              </>
            )}
          </div>

          {/* Versions panel */}
          {showVersions && versions.length > 0 && (
            <Card>
              <h4 className="font-semibold text-gray-800 mb-2">版本历史</h4>
              <div className="space-y-1 max-h-40 overflow-auto">
                {versions.map((v) => (
                  <div key={v.id} className="flex items-center justify-between text-sm py-1 border-b border-gray-100">
                    <span className="text-gray-600">v{v.version_number} — {v.change_summary}</span>
                    <span className="text-gray-400 text-xs">
                      {new Date(v.created_at).toLocaleString("zh-CN")}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Guard results */}
          {guardResult && (
            <Card className="space-y-3 animate-fadeIn">
              <div className="flex items-center gap-4">
                <span className="font-semibold text-gray-800">原创性指数</span>
                <div className="flex-1 bg-gray-100 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full ${guardResult.originality_score >= 70 ? "bg-green-500" : guardResult.originality_score >= 40 ? "bg-amber-500" : "bg-red-500"}`}
                    style={{ width: `${guardResult.originality_score}%` }}
                  />
                </div>
                <span className="font-bold text-lg">{guardResult.originality_score}</span>
              </div>

              {guardResult.suggestions.length > 0 && (
                <div>
                  <h5 className="font-medium text-gray-700 mb-2">写作建议</h5>
                  {guardResult.suggestions.map((s, i) => (
                    <div key={i} className="bg-gray-50 rounded p-3 mb-2 text-sm">
                      <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs">
                        {suggestionLabel[s.type] || s.type}
                      </span>
                      <p className="mt-1"><span className="text-red-400 line-through">{s.original}</span> → <span className="text-green-600">{s.suggested}</span></p>
                      <p className="text-gray-500 mt-1">{s.reason}</p>
                    </div>
                  ))}
                </div>
              )}

              {guardResult.contamination_flags.length > 0 && (
                <div>
                  <h5 className="font-medium text-amber-700 mb-2">⚠️ 污染检测</h5>
                  {guardResult.contamination_flags.map((f, i) => (
                    <div key={i} className="bg-amber-50 border border-amber-200 rounded p-3 mb-2 text-sm">
                      <p className="text-amber-800">「{f.text}」</p>
                      <p className="text-amber-600 mt-1">可能来源：{f.source_hint}（置信度：{Math.round(f.confidence * 100)}%）</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
