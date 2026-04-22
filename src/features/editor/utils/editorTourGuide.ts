const TOUR_KEY = 'hasSeenEditorTour';

export const shouldShowTour = (): boolean => {
    if (typeof window === 'undefined') return false; // SSR guard
    return localStorage.getItem(TOUR_KEY) === null;
};

export const markTourAsSeen = (): void => {
    localStorage.setItem(TOUR_KEY, 'true');
};