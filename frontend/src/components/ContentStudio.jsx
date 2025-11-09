import React, { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback } from './ui/avatar';
import { 
  Sparkles, Upload, X, Send, Video, CheckCircle, XCircle, 
  Film, Loader2, User, Clock, ChevronLeft, FolderOpen
} from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate, useParams } from 'react-router-dom';
import {
  sendDirectorMessage,
  getDirectorProject,
  uploadDirectorSegment
} from '../utils/api';

// Function to convert markdown to plain text
const markdownToPlainText = (text) => {
  if (!text) return '';
  
  return text
    // Remove headers (###, ##, #)
    .replace(/^#{1,6}\s+/gm, '')
    // Remove bold (**text** or __text__)
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    // Remove italic (*text* or _text_)
    .replace(/(\*|_)(.*?)\1/g, '$2')
    // Remove strikethrough (~~text~~)
    .replace(/~~(.*?)~~/g, '$1')
    // Remove inline code (`code`)
    .replace(/`([^`]+)`/g, '$1')
    // Remove code blocks (```code```)
    .replace(/```[\s\S]*?```/g, '')
    // Remove links [text](url)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove images ![alt](url)
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    // Remove horizontal rules (---, ___, ***)
    .replace(/^[\*\-_]{3,}\s*$/gm, '')
    // Remove blockquotes (>)
    .replace(/^>\s+/gm, '')
    // Remove list markers (-, *, +, 1.)
    .replace(/^\s*[-\*\+]\s+/gm, '• ')
    .replace(/^\s*\d+\.\s+/gm, '')
    // Remove extra whitespace
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

// Function to extract clean user goal without research context
const extractCleanUserGoal = (userGoal) => {
  if (!userGoal) return '';
  
  // Split by research context marker and return only the first part
  const parts = userGoal.split(/\[Research Context for AI Director\]:/i);
  return parts[0].trim();
};

export const ContentStudio = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();
  
  const [project, setProject] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [shotList, setShotList] = useState([]);
  const [matchedFormat, setMatchedFormat] = useState(null);
  const [uploadingSegment, setUploadingSegment] = useState(null);
  
  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load project on mount
  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
      const projectData = await getDirectorProject(projectId);
      setProject(projectData);
      
      if (projectData.shot_list) {
        setShotList(projectData.shot_list);
      }
      if (projectData.matched_format) {
        setMatchedFormat(projectData.matched_format);
      }
      
      // Initialize messages with brief summary
      const shotCount = projectData.shot_list ? projectData.shot_list.length : 0;
      const formatName = projectData.matched_format ? projectData.matched_format.name : 'a viral format';
      const platform = projectData.target_platform || 'your platform';
      
      const summary = `You're creating content for ${platform} using the "${formatName}" format with ${shotCount} shots to film.`;
      
      setMessages([{
        role: 'assistant',
        content: `I've created your shot list based on the best viral format for your content. ${summary} Ready to start recording?`,
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error('Error loading project:', error);
      toast.error('Failed to load project');
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    setIsProcessing(true);
    const userMessage = {
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');

    try {
      const result = await sendDirectorMessage(projectId, userMessage.content);
      
      const aiMessage = {
        role: 'assistant',
        content: result.message,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMessage]);

      // Update state from result
      if (result.shot_list) {
        setShotList(result.shot_list);
      }
      if (result.matched_format) {
        setMatchedFormat(result.matched_format);
      }

    } catch (error) {
      console.error('Director error:', error);
      toast.error('Failed to send message');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSendMessage();
    }
  };

  const handleSegmentUpload = async (segment, file) => {
    if (!file.type.startsWith('video/')) {
      toast.error('Please upload a video file');
      return;
    }

    setUploadingSegment(segment.segment_name);
    try {
      await uploadDirectorSegment(projectId, segment.segment_name, file);
      
      toast.success(`${segment.segment_name} uploaded successfully!`);
      
      // Update shot list
      setShotList(prev => prev.map(s => 
        s.segment_name === segment.segment_name 
          ? { ...s, uploaded: true }
          : s
      ));
      
      // Reload project to get latest state
      await loadProject();
      
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload segment');
    } finally {
      setUploadingSegment(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-sky">
      {/* Navigation */}
      <nav className="border-b border-border/50 bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/director')}
                className="gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to Home
              </Button>
              <div className="h-6 w-px bg-border"></div>
              <Badge className="bg-primary/20 text-primary border-primary/30 font-sans animate-pulse">
                <Film className="w-3 h-3 mr-1" />
                Content Studio
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/director/projects')}
                className="gap-2"
              >
                <FolderOpen className="w-4 h-4" />
                All Projects
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Split Screen Layout */}
      <div className="flex h-[calc(100vh-4rem)]">
        
        {/* Left Side - Shot List & Project Info */}
        <div className="w-1/3 border-r border-border/50 bg-background/50 backdrop-blur-sm overflow-y-auto">
          <div className="p-6 space-y-6">
            
            {/* Project Info */}
            {project && (
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="pt-4 pb-4">
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">Project Goal</h3>
                  <p className="text-sm text-foreground">{extractCleanUserGoal(project.user_goal)}</p>
                </CardContent>
              </Card>
            )}

            {/* Matched Format */}
            {matchedFormat && (
              <Card className="border-accent/30 bg-accent/5">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-accent-foreground" />
                    <h3 className="text-sm font-semibold text-foreground">Matched Format</h3>
                  </div>
                  <p className="text-sm font-semibold text-foreground mb-1">{matchedFormat.name}</p>
                  <p className="text-xs text-muted-foreground">{matchedFormat.description}</p>
                </CardContent>
              </Card>
            )}

            {/* Shot List */}
            {shotList.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-foreground">Shot List</h3>
                  <Badge variant="outline" className="text-xs">
                    {shotList.filter(s => s.uploaded).length} / {shotList.length}
                  </Badge>
                </div>
                
                <div className="space-y-3">
                  {shotList.map((shot, index) => (
                    <Card 
                      key={index}
                      className={`transition-all ${
                        shot.uploaded 
                          ? 'bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800' 
                          : 'bg-card border-border hover:border-primary/50'
                      }`}
                    >
                      <CardContent className="pt-4 pb-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              {shot.uploaded ? (
                                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                              ) : (
                                <Clock className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                              )}
                              <div>
                                <h4 className="font-semibold text-sm text-foreground capitalize">
                                  {shot.segment_name.replace('_', ' ')}
                                </h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    {shot.duration}s
                                  </Badge>
                                  {shot.uploaded && (
                                    <button
                                      onClick={async () => {
                                        const msg = `Can you give me feedback on the ${shot.segment_name.replace('_', ' ')} shot?`;
                                        setInputValue(msg);
                                        // Send message automatically
                                        setIsProcessing(true);
                                        const userMessage = {
                                          role: 'user',
                                          content: msg,
                                          timestamp: new Date()
                                        };
                                        setMessages(prev => [...prev, userMessage]);
                                        setInputValue('');
                                        try {
                                          const result = await sendDirectorMessage(projectId, msg);
                                          const aiMessage = {
                                            role: 'assistant',
                                            content: result.message,
                                            timestamp: new Date()
                                          };
                                          setMessages(prev => [...prev, aiMessage]);
                                          if (result.shot_list) setShotList(result.shot_list);
                                        } catch (error) {
                                          console.error('Error:', error);
                                        } finally {
                                          setIsProcessing(false);
                                        }
                                      }}
                                      className="text-xs text-primary hover:underline font-semibold"
                                    >
                                      Get Feedback
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                            {shot.required && !shot.uploaded && (
                              <Badge variant="destructive" className="text-xs">Required</Badge>
                            )}
                          </div>
                          
                          <div className="space-y-2 text-xs">
                            <div>
                              <strong className="text-foreground">Script:</strong>
                              <p className="text-muted-foreground mt-1">{shot.script}</p>
                            </div>
                            <div>
                              <strong className="text-foreground">Visual Guide:</strong>
                              <p className="text-muted-foreground mt-1">{shot.visual_guide}</p>
                            </div>
                          </div>

                          {!shot.uploaded && (
                            <Button
                              size="sm"
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'video/*';
                                input.onchange = (e) => {
                                  const file = e.target.files[0];
                                  if (file) handleSegmentUpload(shot, file);
                                };
                                input.click();
                              }}
                              disabled={uploadingSegment === shot.segment_name}
                              className="w-full"
                              variant="outline"
                            >
                              {uploadingSegment === shot.segment_name ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Uploading...
                                </>
                              ) : (
                                <>
                                  <Upload className="w-4 h-4 mr-2" />
                                  Upload Footage
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side - Chat */}
        <div className="flex-1 flex flex-col">
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((message, index) => (
              <div key={index} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {message.role === 'assistant' && (
                  <Avatar className="w-10 h-10 border-2 border-primary/20 flex-shrink-0">
                    <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                      <Sparkles className="w-5 h-5" />
                    </AvatarFallback>
                  </Avatar>
                )}
                
                <div className={`flex-1 max-w-2xl ${message.role === 'user' ? 'flex flex-col items-end' : ''}`}>
                  <Card className={`${
                    message.role === 'user' 
                      ? 'bg-primary text-primary-foreground border-primary' 
                      : 'bg-card/95 backdrop-blur-sm border-border/50'
                  } shadow-lg`}>
                    <CardContent className="pt-4 pb-4">
                      <div className="text-sm leading-relaxed whitespace-pre-wrap font-sans">
                        {message.role === 'assistant' ? markdownToPlainText(message.content) : message.content}
                      </div>
                    </CardContent>
                  </Card>
                  <span className="text-xs text-muted-foreground mt-1.5 font-sans">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {message.role === 'user' && (
                  <Avatar className="w-10 h-10 border-2 border-primary/20 flex-shrink-0">
                    <AvatarFallback className="bg-muted text-muted-foreground">
                      <User className="w-5 h-5" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}

            {isProcessing && (
              <div className="flex gap-3 justify-start">
                <Avatar className="w-10 h-10 border-2 border-primary/20">
                  <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                    <Sparkles className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
                <Card className="bg-card/95 backdrop-blur-sm border-border/50 shadow-lg">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0s' }}></div>
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                      </div>
                      <span className="text-sm text-muted-foreground font-sans">Thinking...</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="border-t border-border/50 bg-background/80 backdrop-blur-sm p-6">
            {/* Quick Actions */}
            {shotList.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setInputValue("Please provide a comprehensive project status. Include: 1) Overall creative vision and format we're using, 2) Complete shot list with what's been filmed and what's remaining, 3) Quality assessment of uploaded shots so far, 4) Any creative adjustments or suggestions based on progress, 5) Estimated completion percentage and next steps.");
                    textareaRef.current?.focus();
                  }}
                  className="text-xs"
                >
                  📊 Project Status
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setInputValue("Please explain the next shot I need to record. Include: 1) Which shot it is in the sequence, 2) What the script and visual guide are for this shot, 3) Any specific tips or techniques for filming this shot effectively, 4) How this shot fits into the overall narrative. Do I have any questions before I start filming?");
                    textareaRef.current?.focus();
                  }}
                  className="text-xs"
                >
                  🎥 Next Shot
                </Button>
                {shotList.some(s => s.uploaded) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setInputValue("Can you review all my uploaded shots?");
                      textareaRef.current?.focus();
                    }}
                    className="text-xs"
                  >
                    ✨ Review Uploads
                  </Button>
                )}
              </div>
            )}
            
            <Card className="border-border/50 shadow-xl bg-card/95 backdrop-blur-sm">
              <CardContent className="pt-4 pb-4">
                <div className="flex gap-2">
                  <Textarea
                    ref={textareaRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask me anything about your video or tell me you're ready to record..."
                    className="min-h-[80px] resize-none focus:ring-primary font-sans text-base"
                    disabled={isProcessing}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={isProcessing || !inputValue.trim()}
                    className="bg-gradient-primary hover:shadow-glow self-end px-5 h-[80px] transition-all duration-300"
                  >
                    <Send className="w-5 h-5" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2 font-sans">
                  Press <kbd className="px-2 py-1 bg-muted rounded text-xs">⌘ Enter</kbd> to send
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
