export const learningPaths=['Starter','Standard','Premium'] as const;
export type LearningPath=typeof learningPaths[number];
export const pathDescriptions:Record<LearningPath,string>={
 Starter:'Build a foundation in financial awareness.',
 Standard:'Practise applying concepts to everyday decisions.',
 Premium:'Explore more challenging learning material.'
};
export function validLearningPath(value:unknown):value is LearningPath{
 return typeof value==='string'&&(learningPaths as readonly string[]).includes(value);
}
