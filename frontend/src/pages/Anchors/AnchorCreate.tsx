import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Input, Textarea } from "@/components/Input";
import { useToast } from "@/components/Toast";
import { createAnchor } from "@/api/anchors";

export function AnchorCreate() {
  const navigate = useNavigate();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [keywordsInput, setKeywordsInput] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      await createAnchor({
        title: title.trim(),
        content: content.trim(),
        keywords: keywordsInput.split(",").map((s) => s.trim()).filter(Boolean),
        emotional_tags: tagsInput.split(",").map((s) => s.trim()).filter(Boolean),
      });
      toast.success("锚点创建成功（Anchor created）");
      navigate("/anchors");
    } catch {
      toast.error("创建失败（Create failed）");
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">新建认知锚点</h2>
      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="标题" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="核心观点或独特视角" required />
          <Textarea label="内容" value={content} onChange={(e) => setContent(e.target.value)} placeholder="详细描述你的观点、经历或视角..." rows={6} required />
          <Input label="关键词（逗号分隔）" value={keywordsInput} onChange={(e) => setKeywordsInput(e.target.value)} placeholder="如：独立思考, 科技伦理" />
          <Input label="情感标签（逗号分隔）" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="如：坚定, 反思, 好奇" />
          <div className="flex gap-2">
            <Button type="submit" disabled={saving || !title.trim() || !content.trim()}>
              {saving ? "保存中..." : "创建锚点"}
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
