import React from 'react';
import OutreachAndOptimizerSection from './OutreachAndOptimizerSection';
import PlacementRoadmapSection from './PlacementRoadmapSection';

export default function PlacementRoadmap({
  roadmap,
  targetRole,
  emails = [],
  xyzOptimizations = [],
  onCopyToast,
  onOpenTopicGuide,
  mode = 'all',
}) {
  return (
    <div className="space-y-6">
      {(mode === 'all' || mode === 'roadmap') && (
        <PlacementRoadmapSection
          roadmap={roadmap}
          targetRole={targetRole}
          onOpenTopicGuide={onOpenTopicGuide}
        />
      )}
      {(mode === 'all' || mode === 'toolkit') && (
        <OutreachAndOptimizerSection
          emails={emails}
          xyzOptimizations={xyzOptimizations}
          onCopyToast={onCopyToast}
        />
      )}
    </div>
  );
}
