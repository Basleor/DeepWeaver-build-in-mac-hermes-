import { Link } from "react-router-dom";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";

export function Home() {
  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">DeepWeaver 深构者</h2>
        <p className="text-lg text-gray-600">AI 写作守护工具 — 保护你真实的声音</p>
      </div>

      <Card className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">什么是认知锚点？</h3>
        <p className="text-gray-600 leading-relaxed">
          认知锚点是你思想体系中的基石——记录你的核心观点、真实经历和独特视角。
          在 AI 辅助写作的过程中，锚点帮助你守住思想阵地，不被 AI 的表达方式所同化。
        </p>
        <Link to="/anchors/new">
          <Button>创建第一个锚点</Button>
        </Link>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <h4 className="font-semibold text-gray-800 mb-1">⚓ 认知锚定</h4>
          <p className="text-sm text-gray-500">记录核心观点，建立个人认知体系</p>
        </Card>
        <Card>
          <h4 className="font-semibold text-gray-800 mb-1">🛡️ AI 守护</h4>
          <p className="text-sm text-gray-500">AI 只做辅助，不替代你的思想</p>
        </Card>
        <Card>
          <h4 className="font-semibold text-gray-800 mb-1">📊 表达分析</h4>
          <p className="text-sm text-gray-500">识别你的写作风格与表达特质</p>
        </Card>
        <Card>
          <h4 className="font-semibold text-gray-800 mb-1">🔄 版本回溯</h4>
          <p className="text-sm text-gray-500">追踪写作过程中观点的变化路径</p>
        </Card>
      </div>
    </div>
  );
}
