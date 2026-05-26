import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Input, Textarea } from "@/components/Input";
import { useToast } from "@/components/Toast";
import { fetchAnchor, updateAnchor } from "@/api/anchors";

export function AnchorEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [keywordsInput, setKeywordsInput] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchAnchor(id)
      .then((anchor) => {
        setTitle(anchor.title);
        setContent(anchor.content);
        setKeywordsInput(anchor.keywords.join(", "));
        setTagsInput(anchor.emotional_tags.join(", "));
      })
      .catch(() => toast.error("加载锚点失败（Failed to load anchor）"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      await updateAnchor(id, {
        title: title.trim(),
        content: content.trim(),
        keywords: keywordsInput.split(",").map((s) => s.trim()).filter(Boolean),
        emotional_tags: tagsInput.split(",").map((s) => s.trim()).filter(Boolean),
      });
      toast.success("修改已保存（Changes saved）");
      navigate("/anchors");
    } catch {
      toast.error("保存失败（Save failed）");
      setSaving(false);
    }
  };

  if (loading) return <p className="text-gray-400">加载中...</p>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">编辑认知锚点</h2>
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="标题" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Textarea label="内容" value={content} onChange={(e) => setContent(e.target.value)} rows={6} required />
          <Input label="关键词（逗号分隔）" value={keywordsInput} onChange={(e) => setKeywordsInput(e.target.value)} />
          <Input label="情感标签（逗号分隔）" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" disabled={saving || !title.trim() || !content.trim()}>
              {saving ? "保存中..." : "保存修改"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate("/anchors")}>
              取消
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
