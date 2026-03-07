"""
Training Script for SmartContainer Model
This script uses the existing Feature_Engineer and Model classes from your repository
and adds the functionality to save the trained model as a pickle file.
"""

import pickle
import pandas as pd
import sys
import os

# Add the parent directory to the Python path so we can import SmartContainer
# This assumes the training script is in the same directory as the SmartContainer folder
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Import your existing classes
from SmartContainer.Feature_Engineer import FeatureEngineer
from SmartContainer.Models import Model


def train_and_save_model(
    csv_path='Historical_Data.csv',
    output_path='trained_model.pkl',
    test_size=0.2
):
    """
    Train the model using your existing Feature_Engineer and Model classes,
    then save the trained model as a pickle file.
    
    Args:
        csv_path: Path to the historical training data CSV
        output_path: Where to save the trained model pickle file
        test_size: Proportion of data to use for testing (default 0.2)
    """
    print("="*60)
    print("SmartContainer Model Training")
    print("="*60)
    
    print(f"\n1. Loading data from {csv_path}...")
    # Use your existing FeatureEngineer class exactly as it is
    feature_engineer = FeatureEngineer(csv_path)
    
    print("2. Engineering features...")
    # This calls your existing engineer_features method
    X, y1, y2 = feature_engineer.engineer_features()
    print(f"   Created {X.shape[1]} features from {X.shape[0]} samples")
    
    print("\n3. Training model...")
    # Create an instance of your existing Model class
    model = Model()
    
    # Train using your existing train_model method
    # We use y2 which is the multi-class target (Clear=0, Low Risk=1, Critical=2)
    # This is more informative than y1 which is just binary (Clear/Not Clear)
    print("   Using multi-class classification (Clear, Low Risk, Critical)")
    model.train_model(X, y2, test_size=test_size, stratify=True)
    
    print("\n4. Preparing model package for saving...")
    # We need to save not just the model, but also the label encoders
    # that were created during feature engineering. These are needed to
    # process new data in the same way during prediction.
    
    # The label encoders are stored in the feature_engineer object
    # We need to extract them so they can be saved with the model
    label_encoders = {}
    
    # Your Feature_Engineer creates label encoders for these columns
    categorical_cols = [
        'Trade_Regime (Import / Export / Transit)',
        'Origin_Country',
        'Destination_Country',
        'Destination_Port',
        'Shipping_Line',
        'route'
    ]
    
    # Extract the label encoders from the feature engineering process
    # These were created when the categorical columns were encoded
    print("   Extracting label encoders for categorical columns...")
    
    # Since your original code doesn't store the label encoders explicitly,
    # we need to recreate them. The best approach is to re-run the encoding
    # on the training data and save those encoders.
    from sklearn.preprocessing import LabelEncoder
    
    # Get the original dataframe with the engineered features
    df = feature_engineer.df
    
    for col in categorical_cols:
        if col in df.columns:
            le = LabelEncoder()
            # Fit the encoder on the training data
            le.fit(df[col].astype(str))
            label_encoders[col] = le
            print(f"   - {col}: {len(le.classes_)} unique values")
    
    # Get the list of feature names in the correct order
    feature_names = list(X.columns)
    
    # Create the complete model package
    model_package = {
        'model': model.model,  # The trained XGBoost classifier
        'label_encoders': label_encoders,  # Label encoders for categorical variables
        'feature_names': feature_names  # Feature names in the correct order
    }
    
    print(f"\n5. Saving model package to {output_path}...")
    with open(output_path, 'wb') as f:
        pickle.dump(model_package, f)
    
    print("\n" + "="*60)
    print("Training Complete!")
    print("="*60)
    print(f"Trained model saved to: {output_path}")
    print(f"Model type: XGBoost Classifier")
    print(f"Number of features: {len(feature_names)}")
    print(f"Training samples: {X.shape[0]}")
    print("\nYou can now use this trained model in your backend by loading it")
    print("with pickle and using it to make predictions on new data.")
    print("="*60)
    
    return model_package


if __name__ == '__main__':
    # Train the model using the historical data
    # Make sure Historical_Data.csv is in the same directory as this script
    train_and_save_model(
        csv_path='Historical_Data.csv',
        output_path='trained_model.pkl',
        test_size=0.2
    )
