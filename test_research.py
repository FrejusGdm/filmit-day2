"""Test script for YouTube research service"""
import asyncio
import sys
import os
sys.path.insert(0, '/app/backend')

# Set environment variables
os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = '/app/backend/google-credentials.json'
os.environ['GOOGLE_CLOUD_PROJECT'] = 'filmit-477707'
os.environ['GOOGLE_CLOUD_LOCATION'] = 'us-central1'

from services.youtube_research_service import YouTubeResearchService

async def test_research():
    # Initialize service
    service = YouTubeResearchService(
        youtube_api_key="AIzaSyDKF6KHhHTyw4ly9-hsGcHjvCxue9QIrZw",
        emergent_llm_key="sk-emergent-eF5D850F599549c334"
    )
    
    # Initialize index
    service.initialize_index()
    print("✅ Vectra index initialized\n")
    
    # Research the Cluely demo video
    video_url = "https://www.youtube.com/watch?v=FAPrWsBgFc8"
    print(f"🔍 Researching video: {video_url}\n")
    
    try:
        analysis = await service.research_video(video_url)
        
        print("=" * 80)
        print("✅ VIDEO ANALYSIS COMPLETE")
        print("=" * 80)
        print(f"\n📹 Video ID: {analysis['video_id']}")
        print(f"📝 Format Name: {analysis.get('format_name', 'N/A')}")
        print(f"📊 Description: {analysis.get('format_description', 'N/A')}")
        print(f"\n🎬 Video Structure:")
        
        for i, segment in enumerate(analysis.get('video_structure', [])[:5], 1):
            print(f"  {i}. {segment.get('segment', 'N/A')}: {segment.get('description', 'N/A')}")
        
        print(f"\n✂️ Editing Patterns:")
        editing = analysis.get('editing_patterns', {})
        for key, value in editing.items():
            print(f"  - {key}: {value}")
        
        print(f"\n🚀 Engagement Tactics:")
        for tactic in analysis.get('engagement_tactics', [])[:5]:
            print(f"  - {tactic}")
        
        print(f"\n💡 Hook Strategy: {analysis.get('hook_strategy', 'N/A')}")
        
        print(f"\n📈 Success Metrics:")
        metrics = analysis.get('success_metrics', {})
        for key, value in metrics.items():
            print(f"  - {key}: {value}")
        
        print(f"\n🎯 Platform Fit: {', '.join(analysis.get('platform_fit', []))}")
        print(f"👥 Target Audience: {analysis.get('target_audience', 'N/A')}")
        
        print("\n" + "=" * 80)
        print("✅ Analysis stored in vector database!")
        print("=" * 80)
        
        # Test search
        print("\n\n🔍 Testing semantic search...")
        results = await service.search_viral_formats("provocative product launch with viral marketing", top_k=3)
        
        print(f"\n Found {len(results)} matching formats:")
        for i, result in enumerate(results, 1):
            print(f"\n  {i}. {result.get('format_name', 'N/A')} (Score: {result['score']:.3f})")
            print(f"     {result.get('format_description', 'N/A')}")
        
        print("\n✅ Test complete!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_research())
