import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import mammoth from 'mammoth';
import { 
  FileText, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Loader2, 
  Settings, 
  BookOpen,
  Layout,
  FileSearch,
  CheckSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeThesis, checkFormatting, ThesisStructure } from './services/gemini';
import { generateFormattedDoc } from './services/docGenerator';
import { cn } from './lib/utils';

interface FormattingIssue {
  category: string;
  description: string;
  severity: 'error' | 'warning' | 'info';
}

export default function App() {
  const [thesisFile, setThesisFile] = useState<File | null>(null);
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [step, setStep] = useState<'upload' | 'analyzing' | 'results'>('upload');
  const [structure, setStructure] = useState<ThesisStructure | null>(null);
  const [issues, setIssues] = useState<FormattingIssue[]>([]);
  const [progress, setProgress] = useState(0);

  const onDropThesis = useCallback((acceptedFiles: File[]) => {
    setThesisFile(acceptedFiles[0]);
  }, []);

  const onDropTemplate = useCallback((acceptedFiles: File[]) => {
    setTemplateFile(acceptedFiles[0]);
  }, []);

  const { getRootProps: getThesisProps, getInputProps: getThesisInput, isDragActive: isThesisActive } = useDropzone({
    onDrop: onDropThesis,
    accept: { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    multiple: false
  });

  const { getRootProps: getTemplateProps, getInputProps: getTemplateInput, isDragActive: isTemplateActive } = useDropzone({
    onDrop: onDropTemplate,
    accept: { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    multiple: false
  });

  const handleAnalyze = async () => {
    if (!thesisFile) return;

    setIsAnalyzing(true);
    setStep('analyzing');
    setProgress(10);

    try {
      // 1. Read Thesis
      const arrayBuffer = await thesisFile.arrayBuffer();
      const { value: thesisText } = await mammoth.extractRawText({ arrayBuffer });
      setProgress(30);

      // 2. Read Template (if exists)
      let templateRules = "";
      if (templateFile) {
        const templateBuffer = await templateFile.arrayBuffer();
        const { value: templateText } = await mammoth.extractRawText({ arrayBuffer: templateBuffer });
        templateRules = templateText;
      }
      setProgress(50);

      // 3. AI Analysis
      const thesisStructure = await analyzeThesis(thesisText, templateRules);
      setStructure(thesisStructure);
      setProgress(80);

      // 4. Formatting Check
      const checkResult = await checkFormatting(thesisText, thesisStructure, templateRules);
      setIssues(checkResult.issues || []);
      setProgress(100);

      setStep('results');
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("分析失败，请检查文件格式或重试。");
      setStep('upload');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDownload = async () => {
    if (structure) {
      await generateFormattedDoc(structure);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-indigo-200 shadow-lg">
              <BookOpen className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">ThesisFormatter</h1>
              <p className="text-xs text-slate-500 font-medium">毕业论文智能排版助手</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          {step === 'upload' && (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4">
                <h2 className="text-3xl font-bold text-slate-900">开始您的论文排版</h2>
                <p className="text-slate-500 max-w-lg mx-auto">
                  上传您的论文初稿和学校模板，我们将自动识别格式规范并为您生成完美的排版。
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Thesis Upload */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-500" />
                    论文初稿 (.docx)
                  </label>
                  <div 
                    {...getThesisProps()} 
                    className={cn(
                      "border-2 border-dashed rounded-2xl p-8 transition-all cursor-pointer flex flex-col items-center justify-center gap-4 min-h-[240px]",
                      isThesisActive ? "border-indigo-500 bg-indigo-50/50" : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/50",
                      thesisFile && "border-emerald-500 bg-emerald-50/10"
                    )}
                  >
                    <input {...getThesisInput()} />
                    {thesisFile ? (
                      <>
                        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                          <CheckCircle2 className="text-emerald-600 w-8 h-8" />
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-slate-900">{thesisFile.name}</p>
                          <p className="text-xs text-slate-500">已就绪，点击更换</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                          <Upload className="text-slate-400 w-8 h-8" />
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-slate-900">点击或拖拽上传</p>
                          <p className="text-xs text-slate-500">支持标准 .docx 格式</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Template Upload */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Layout className="w-4 h-4 text-amber-500" />
                    学校/学院模板 (可选)
                  </label>
                  <div 
                    {...getTemplateProps()} 
                    className={cn(
                      "border-2 border-dashed rounded-2xl p-8 transition-all cursor-pointer flex flex-col items-center justify-center gap-4 min-h-[240px]",
                      isTemplateActive ? "border-amber-500 bg-amber-50/50" : "border-slate-200 bg-white hover:border-amber-300 hover:bg-slate-50/50",
                      templateFile && "border-emerald-500 bg-emerald-50/10"
                    )}
                  >
                    <input {...getTemplateInput()} />
                    {templateFile ? (
                      <>
                        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                          <CheckCircle2 className="text-emerald-600 w-8 h-8" />
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-slate-900">{templateFile.name}</p>
                          <p className="text-xs text-slate-500">已就绪，点击更换</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                          <Settings className="text-slate-400 w-8 h-8" />
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-slate-900">上传学校规范或样例</p>
                          <p className="text-xs text-slate-500">未上传将使用通用学术规范</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <button
                  onClick={handleAnalyze}
                  disabled={!thesisFile || isAnalyzing}
                  className={cn(
                    "px-12 py-4 rounded-xl font-bold text-lg shadow-xl transition-all flex items-center gap-3",
                    thesisFile && !isAnalyzing 
                      ? "bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-1 active:translate-y-0" 
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  )}
                >
                  {isAnalyzing ? <Loader2 className="w-6 h-6 animate-spin" /> : <FileSearch className="w-6 h-6" />}
                  开始智能分析
                </button>
              </div>
            </motion.div>
          )}

          {step === 'analyzing' && (
            <motion.div 
              key="analyzing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="flex flex-col items-center justify-center py-20 space-y-8"
            >
              <div className="relative">
                <div className="w-32 h-32 border-4 border-indigo-100 rounded-full" />
                <div 
                  className="absolute top-0 left-0 w-32 h-32 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin" 
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-bold text-indigo-600">{progress}%</span>
                </div>
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-2xl font-bold text-slate-900">正在深度解析论文...</h3>
                <p className="text-slate-500">AI 正在识别标题层级、参考文献和图表题注</p>
              </div>
              <div className="w-full max-w-md h-2 bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-indigo-600"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                />
              </div>
            </motion.div>
          )}

          {step === 'results' && structure && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">分析报告</h2>
                  <p className="text-slate-500">已完成对《{structure.title}》的格式审查</p>
                </div>
                <button
                  onClick={handleDownload}
                  className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                >
                  <Download className="w-5 h-5" />
                  下载排版后的文档
                </button>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {/* Stats */}
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-2">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">章节数量</p>
                  <p className="text-3xl font-bold text-slate-900">{structure.sections.length}</p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-2">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">参考文献</p>
                  <p className="text-3xl font-bold text-slate-900">{structure.references.length}</p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-2">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">图表数量</p>
                  <p className="text-3xl font-bold text-slate-900">{structure.figures.length + structure.tables.length}</p>
                </div>
              </div>

              {/* Issues List */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <CheckSquare className="w-5 h-5 text-indigo-500" />
                    排版建议与发现
                  </h3>
                  <span className="text-xs font-medium px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full">
                    {issues.length} 个提醒
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {issues.length > 0 ? issues.map((issue, idx) => (
                    <div key={idx} className="p-6 flex gap-4 hover:bg-slate-50/50 transition-colors">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                        issue.severity === 'error' ? "bg-rose-100 text-rose-600" : 
                        issue.severity === 'warning' ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600"
                      )}>
                        {issue.severity === 'error' ? <AlertCircle className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{issue.category}</span>
                          <span className={cn(
                            "text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded",
                            issue.severity === 'error' ? "bg-rose-100 text-rose-700" : 
                            issue.severity === 'warning' ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                          )}>
                            {issue.severity}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">{issue.description}</p>
                      </div>
                    </div>
                  )) : (
                    <div className="p-12 text-center space-y-3">
                      <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <p className="font-bold text-slate-900">未发现明显的排版错误！</p>
                      <p className="text-sm text-slate-500">您的文档结构非常清晰，符合标准排版规范。</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-center">
                <button
                  onClick={() => setStep('upload')}
                  className="text-slate-500 hover:text-slate-900 font-medium transition-colors"
                >
                  重新上传文件
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto px-4 py-12 text-center border-t border-slate-200 mt-12">
        <p className="text-sm text-slate-400">
          © 2026 ThesisFormatter. 智能排版技术由 Google Gemini 提供支持。
        </p>
      </footer>
    </div>
  );
}
