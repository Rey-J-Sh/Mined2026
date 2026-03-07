"""
Model Prediction Module for SmartContainer Risk Engine
This version uses your existing Feature_Engineer class from the SmartContainer repository.
"""

import pickle
import pandas as pd
import numpy as np
import tempfile
import os
from typing import Dict, Any, List
from pathlib import Path


class RiskPredictor:
    """
    Main prediction class that loads the trained model and makes risk predictions.
    Uses your existing Feature_Engineer class for consistency with training.
    """
    
    def __init__(self, model_path: str):
        """
        Load the trained model and associated metadata.
        
        Args:
            model_path: Path to the pickled model file
        """
        self.model_path = Path(model_path)
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model file not found: {model_path}")
        
        with open(self.model_path, 'rb') as f:
            model_package = pickle.load(f)
        
        self.model = model_package['model']
        self.label_encoders = model_package['label_encoders']
        self.feature_names = model_package['feature_names']
        
        # Risk level mapping from model predictions
        self.risk_level_map = {
            0: 'Clear',
            1: 'Low Risk',
            2: 'Critical'
        }
    
    def predict(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """
        Make risk predictions on a batch of containers.
        Uses your existing Feature_Engineer class to maintain consistency with training.
        
        Args:
            df: DataFrame with raw shipping container data
            
        Returns:
            List of dictionaries, each containing prediction results for one container
        """
        # Import your Feature_Engineer class
        # We do this inside the method to avoid import issues when the module loads
        try:
            from SmartContainer.Feature_Engineer import FeatureEngineer
        except ImportError:
            # Fallback for when SmartContainer is not in the path
            import sys
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
            from SmartContainer.Feature_Engineer import FeatureEngineer
        
        # Store original data for later reference
        original_df = df.copy()
        
        # Save the dataframe to a temporary CSV file
        # This is because your FeatureEngineer class expects a file path, not a DataFrame
        with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False, newline='') as tmp_file:
            temp_csv_path = tmp_file.name
            df.to_csv(temp_csv_path, index=False)
        
        try:
            # Use your existing FeatureEngineer class exactly as it is
            feature_engineer = FeatureEngineer(temp_csv_path)
            X, y1, y2 = feature_engineer.engineer_features()
            
            # Make sure features are in the correct order
            # This is important because the model expects features in a specific order
            X = X[self.feature_names]
            
        finally:
            # Clean up the temporary file
            if os.path.exists(temp_csv_path):
                os.unlink(temp_csv_path)
        
        # Make predictions using your trained model
        y_pred = self.model.predict(X)  # Class predictions (0, 1, 2)
        probs = self.model.predict_proba(X)  # Probability matrix (n_samples x n_classes)
        
        # Calculate risk scores (0 to 1 scale)
        # Weight: Clear=0, Low Risk=0.5, Critical=1.0
        # Risk score = 0*P(Clear) + 0.5*P(Low) + 1.0*P(Critical)
        risk_scores = []
        for prob_row in probs:
            risk_score = 0.0 * prob_row[0] + 0.5 * prob_row[1] + 1.0 * prob_row[2]
            risk_scores.append(risk_score)
        
        # Build results
        results = []
        for idx in range(len(original_df)):
            # Get original row data
            row_dict = original_df.iloc[idx].to_dict()
            
            # Add predictions
            row_dict['Risk_Score'] = float(risk_scores[idx])
            row_dict['Risk_Level'] = self.risk_level_map[int(y_pred[idx])]
            
            # Generate explanation summary
            row_dict['Explanation_Summary'] = self._generate_explanation(
                original_df.iloc[idx],
                feature_engineer.df.iloc[idx],
                risk_scores[idx],
                y_pred[idx],
                probs[idx]
            )
            
            results.append(row_dict)
        
        return results
    
    def _generate_explanation(
        self, 
        original_row: pd.Series, 
        engineered_row: pd.Series,
        risk_score: float,
        risk_class: int,
        probabilities: np.ndarray
    ) -> str:
        """
        Generate a human-readable explanation for the risk prediction.
        
        Args:
            original_row: Original data row
            engineered_row: Row with engineered features
            risk_score: Calculated risk score
            risk_class: Predicted risk class
            probabilities: Probability array [P(Clear), P(Low), P(Critical)]
            
        Returns:
            Explanation string
        """
        explanations = []
        
        # Check weight discrepancies
        if 'weight_diff' in engineered_row:
            weight_diff = engineered_row['weight_diff']
            if weight_diff > 100:
                explanations.append(f"Significant weight discrepancy detected ({weight_diff:.1f} kg difference)")
            elif weight_diff > 50:
                explanations.append(f"Moderate weight discrepancy ({weight_diff:.1f} kg difference)")
        
        # Check weight ratio anomalies
        if 'weight_ratio' in engineered_row:
            weight_ratio = engineered_row['weight_ratio']
            if weight_ratio < 0.9 or weight_ratio > 1.1:
                explanations.append(f"Measured weight differs from declared weight by {abs(1-weight_ratio)*100:.1f}%")
        
        # Check value anomalies
        if 'importer_value_dev' in engineered_row:
            value_dev = engineered_row['importer_value_dev']
            if abs(value_dev) > 100000:
                if value_dev > 0:
                    explanations.append("Declared value significantly higher than importer's average")
                else:
                    explanations.append("Declared value significantly lower than importer's average")
        
        # Check exporter value patterns
        if 'exporter_value_dev' in engineered_row:
            exp_value_dev = engineered_row['exporter_value_dev']
            if abs(exp_value_dev) > 100000:
                if exp_value_dev > 0:
                    explanations.append("Value higher than typical for this exporter")
                else:
                    explanations.append("Value lower than typical for this exporter")
        
        # Check dwell time
        if 'dwell_zscore' in engineered_row:
            dwell_z = engineered_row['dwell_zscore']
            if dwell_z > 2:
                explanations.append("Unusually long dwell time at port")
            elif dwell_z < -2:
                explanations.append("Unusually short dwell time at port")
        
        # Check HS code value deviation
        if 'hs_value_deviation' in engineered_row:
            hs_dev = engineered_row['hs_value_deviation']
            if abs(hs_dev) > 1000:
                explanations.append("Value per kg significantly different from typical for this product category")
        
        # Add confidence information
        confidence = float(np.max(probabilities))
        if confidence < 0.6:
            explanations.append(f"Model has moderate confidence ({confidence*100:.0f}%) - recommend manual review")
        
        # Default explanations based on risk class if no specific factors found
        if not explanations:
            if risk_class == 2:  # Critical
                explanations.append("Multiple risk indicators detected requiring detailed inspection")
            elif risk_class == 1:  # Low Risk
                explanations.append("Minor anomalies detected warranting additional review")
            else:  # Clear
                explanations.append("No significant risk factors detected")
        
        return "; ".join(explanations)


# Singleton predictor instance (loaded once when backend starts)
_predictor_instance = None


def initialize_predictor(model_path: str) -> None:
    """
    Initialize the global predictor instance.
    Should be called once when the FastAPI app starts.
    
    Args:
        model_path: Path to the trained model pickle file
    """
    global _predictor_instance
    _predictor_instance = RiskPredictor(model_path)


def get_predictor() -> RiskPredictor:
    """
    Get the global predictor instance.
    
    Returns:
        RiskPredictor instance
        
    Raises:
        RuntimeError: If predictor has not been initialized
    """
    if _predictor_instance is None:
        raise RuntimeError(
            "Predictor not initialized. Call initialize_predictor() first."
        )
    return _predictor_instance


def predict_from_dataframe(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """
    Convenience function to make predictions using the global predictor.
    
    Args:
        df: DataFrame with shipping container data
        
    Returns:
        List of prediction dictionaries
    """
    predictor = get_predictor()
    return predictor.predict(df)
