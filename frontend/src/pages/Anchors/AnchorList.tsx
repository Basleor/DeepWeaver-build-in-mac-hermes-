import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast";
import { fetchAnchors, deleteAnchor, type Anchor } from "@/api/anchors";

export function AnchorList() {
  const [anchors, setAnchors] = useState<Anchor[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchAnchors()
      .then(setAnchors)
      .catch(() => toast.error("加载锚点失败（Failed to load anchors）"))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`确定要删除锚点「${title}」吗？`)) return;
    try {
      await deleteAnchor(id);
      setAnchors((prev) => prev.filter((a) => a.id !== id));
      toast.success(`已删除「${title}」`);
    } catch {
      toast.error("删除失败（Delete failed）");
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">认知锚点</h2>
        <Link to="/anchors/new">
          <Button>新建锚点</Button>
        </Link>
      </div>

      {loading && <p className="text-gray-400">加载中...</p>}

      {!loading && anchors.length === 0 && (
        <Card className="text-center py-8">
          <p className="text-gray-400 mb-4">还没有创建认知锚点</p>
          <Link to="/anchors/new">
            <Button>创建第一个锚点</Button>
          </Link>
        </Card>
      )}

      <div className="space-y-3">
        {anchors.map((anchor) => (
          <Card key={anchor.id} onClick={() => navigate(`/anchors/${anchor.id}/edit`)}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-800 truncate">{anchor.title}</h3>
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{anchor.content}</p>
                {(anchor.keywords.length > 0 || anchor.emotional_tags.length > 0) && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {anchor.keywords.map((kw) => (
                      <span key={kw} className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">
                        {kw}
                      </span>
                    ))}
                    {anchor.emotional_tags.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded text-xs font-medium">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-red-500 hover:text-red-700"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(anchor.id, anchor.title);
                }}
              >
                删除
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
